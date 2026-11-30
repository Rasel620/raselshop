import difflib
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import require_admin
from ..database import get_db

router = APIRouter(prefix="/api/products", tags=["products"])

FUZZY_CUTOFF = 0.72


def _combined_text(product: models.Product) -> str:
    """Everything about a product a visitor might search for, in both languages."""
    return " ".join(
        [
            product.name_en or "",
            product.name_bn or "",
            product.description_en or "",
            product.description_bn or "",
            product.category or "",
            product.keywords or "",
        ]
    ).lower()


def _words(text: str) -> List[str]:
    return [w.strip(".,!?;:()[]{}\"'") for w in text.lower().split() if w.strip()]


def _exact_match(product: models.Product, tokens: List[str]) -> bool:
    text = _combined_text(product)
    return all(token in text for token in tokens)


def _fuzzy_match(product: models.Product, tokens: List[str]) -> bool:
    """Typo-tolerant match: every typed word must be close to some real word
    of the product (e.g. 'hedphone' ~ 'headphone', 'হেডফন' ~ 'হেডফোন')."""
    words = _words(_combined_text(product))
    for token in tokens:
        if token in _combined_text(product):
            continue
        if not any(
            difflib.SequenceMatcher(None, token, word).ratio() >= FUZZY_CUTOFF
            for word in words
        ):
            return False
    return True


def _vocabulary(products: List[models.Product]) -> List[str]:
    vocab = set()
    for product in products:
        vocab.update(_words(_combined_text(product)))
    return sorted(vocab)


def _correct_query(products: List[models.Product], search: str) -> Optional[str]:
    """Return a corrected version of the query, or None if nothing close exists."""
    tokens = _words(search)
    if not tokens:
        return None
    vocab = _vocabulary(products)
    corrected = []
    changed = False
    for token in tokens:
        if any(token in _combined_text(p) for p in products):
            corrected.append(token)
            continue
        close = difflib.get_close_matches(token, vocab, n=1, cutoff=FUZZY_CUTOFF)
        if close:
            corrected.append(close[0])
            changed = True
        else:
            corrected.append(token)
    if not changed:
        return None
    candidate = " ".join(corrected)
    if any(_exact_match(p, corrected) or _fuzzy_match(p, corrected) for p in products):
        return candidate
    return None


@router.get("", response_model=List[schemas.ProductOut])
def list_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Product)
    if category:
        query = query.filter(models.Product.category == category)
    products = query.order_by(models.Product.id.desc()).all()

    if not search:
        return products

    tokens = _words(search)
    if not tokens:
        return products

    # 1) Exact cross-language match (English / Bangla / mixed)
    exact = [p for p in products if _exact_match(p, tokens)]
    if exact:
        return exact

    # 2) "Did you mean" correction, e.g. hedphone -> headphone
    corrected = _correct_query(products, search)
    if corrected:
        fixed_tokens = _words(corrected)
        fixed = [p for p in products if _exact_match(p, fixed_tokens)]
        if fixed:
            return fixed

    # 3) Fuzzy fallback: show the closest products even with spelling mistakes
    return [p for p in products if _fuzzy_match(p, tokens)]


@router.get("/categories", response_model=List[str])
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(models.Product.category).distinct().all()
    return sorted(r[0] for r in rows)


@router.get("/suggestion")
def search_suggestion(search: str, db: Session = Depends(get_db)):
    """For the 'Did you mean ...?' message above the search results."""
    products = db.query(models.Product).all()
    return {"suggestion": _correct_query(products, search)}


@router.get("/{product_id}", response_model=schemas.ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("", response_model=schemas.ProductOut, dependencies=[Depends(require_admin)])
def create_product(data: schemas.ProductCreate, db: Session = Depends(get_db)):
    product = models.Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.put("/{product_id}", response_model=schemas.ProductOut, dependencies=[Depends(require_admin)])
def update_product(product_id: int, data: schemas.ProductUpdate, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in data.model_dump().items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}", dependencies=[Depends(require_admin)])
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    # Order items reference the product; deleting it would break the order
    # history (and the database foreign key). Refuse with a clear message.
    ordered = (
        db.query(models.OrderItem)
        .filter(models.OrderItem.product_id == product_id)
        .count()
    )
    if ordered:
        raise HTTPException(
            status_code=400,
            detail="This product has past orders and cannot be deleted. Set its stock to 0 to hide it from buyers.",
        )
    db.delete(product)
    db.commit()
    return {"ok": True}
