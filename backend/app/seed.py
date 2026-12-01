from sqlalchemy.orm import Session

from . import models

# Sample ELECTRONICS products so the shop is not empty on first run.
# Rasel asked for electronics samples for now (2026-11-26).
# He can edit / delete all of these from the Admin panel.
SAMPLE_PRODUCTS = [
    dict(name_en="Wireless Headphones", name_bn="ওয়্যারলেস হেডফোন",
         description_en="Bluetooth 5.3 headphones with 40 hours of battery life and deep bass.",
         description_bn="ব্লুটুথ ৫.৩ হেডফোন, ৪০ ঘণ্টা ব্যাটারি লাইফ ও ডিপ বেস।",
         price=1850, old_price=2500, category="Audio",
         keywords="headphone headphones হেডফোন hedfon earphone ইয়ারফোন headset হেডসেট bluetooth ব্লুটুথ wireless ওয়্যারলেস audio অডিও",
         image_url="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&h=600&q=80", stock=25),
    dict(name_en="Wireless Earbuds", name_bn="ওয়্যারলেস ইয়ারবাডস",
         description_en="True wireless earbuds with noise cancellation and a charging case.",
         description_bn="নয়েজ ক্যানসেলেশন ও চার্জিং কেসসহ ট্রু ওয়্যারলেস ইয়ারবাডস।",
         price=1450, old_price=1990, category="Audio",
         keywords="earbuds ইয়ারবাডস earphone ইয়ারফোন airpods এয়ারপডস bluetooth ব্লুটুথ wireless ওয়্যারলেস audio অডিও",
         image_url="https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&h=600&q=80", stock=40),
    dict(name_en="Bluetooth Speaker", name_bn="ব্লুটুথ স্পিকার",
         description_en="Portable Bluetooth speaker, waterproof, 12 hours of playtime.",
         description_bn="পোর্টেবল ব্লুটুথ স্পিকার, ওয়াটারপ্রুফ, ১২ ঘণ্টা প্লেটাইম।",
         price=2250, old_price=None, category="Audio",
         keywords="speaker স্পিকার bluetooth ব্লুটুথ sound সাউন্ড audio অডিও",
         image_url="https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&h=600&q=80", stock=20),
    dict(name_en="Smart Watch", name_bn="স্মার্ট ওয়াচ",
         description_en="AMOLED display smart watch with heart-rate and fitness tracking.",
         description_bn="AMOLED ডিসপ্লে স্মার্ট ওয়াচ, হার্ট-রেট ও ফিটনেস ট্র্যাকিংসহ।",
         price=3200, old_price=4200, category="Wearables",
         keywords="watch ঘড়ি smartwatch স্মার্টওয়াচ স্মার্ট ঘড়ি ghori fitness ফিটনেস",
         image_url="https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&h=600&q=80", stock=18),
    dict(name_en="Smartphone (8GB / 128GB)", name_bn="স্মার্টফোন (৮GB / ১২৮GB)",
         description_en="6.7-inch display, 8GB RAM, 128GB storage, 5000mAh battery.",
         description_bn="৬.৭ ইঞ্চি ডিসপ্লে, ৮GB RAM, ১২৮GB স্টোরেজ, ৫০০০mAh ব্যাটারি।",
         price=18500, old_price=21000, category="Phones",
         keywords="phone ফোন smartphone স্মার্টফোন mobile মোবাইল mobail android অ্যান্ড্রয়েড",
         image_url="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&h=600&q=80", stock=12),
    dict(name_en="Laptop (Core i5 / 16GB / 512GB SSD)", name_bn="ল্যাপটপ (Core i5 / 16GB / 512GB SSD)",
         description_en="14-inch laptop for office, study and everyday work.",
         description_bn="অফিস, পড়াশোনা ও দৈনন্দিন কাজের জন্য ১৪ ইঞ্চি ল্যাপটপ।",
         price=68500, old_price=75000, category="Computers",
         keywords="laptop ল্যাপটপ computer কম্পিউটার notebook নোটবুক",
         image_url="https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&h=600&q=80", stock=7),
    dict(name_en="Mechanical Keyboard", name_bn="মেকানিক্যাল কিবোর্ড",
         description_en="RGB backlit mechanical keyboard with hot-swappable switches.",
         description_bn="হট-সোয়াপেবল সুইচসহ RGB ব্যাকলিট মেকানিক্যাল কিবোর্ড।",
         price=2850, old_price=3400, category="Computers",
         keywords="keyboard কিবোর্ড kibord mechanical gaming গেমিং",
         image_url="https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?auto=format&fit=crop&w=600&h=600&q=80", stock=30),
    dict(name_en="27-inch 4K Monitor", name_bn="২৭ ইঞ্চি 4K মনিটর",
         description_en="27-inch 4K IPS monitor with thin bezels and eye-care mode.",
         description_bn="পাতলা বেজেল ও আই-কেয়ার মোডসহ ২৭ ইঞ্চি 4K IPS মনিটর।",
         price=32500, old_price=None, category="Computers",
         keywords="monitor মনিটর display ডিসপ্লে screen স্ক্রিন 4k",
         image_url="https://images.unsplash.com/photo-1527443154391-507e9dc6c5cc?auto=format&fit=crop&w=600&h=600&q=80", stock=9),
    dict(name_en="Power Bank 20000mAh", name_bn="পাওয়ার ব্যাংক ২০০০০mAh",
         description_en="20000mAh fast-charging power bank with two USB ports.",
         description_bn="দুটি USB পোর্টসহ ২০০০০mAh ফাস্ট-চার্জিং পাওয়ার ব্যাংক।",
         price=1650, old_price=2100, category="Accessories",
         keywords="power bank পাওয়ার ব্যাংক charger চার্জার battery ব্যাটারি",
         image_url="https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&h=600&q=80", stock=50),
    dict(name_en="DSLR Camera 24MP", name_bn="DSLR ক্যামেরা 24MP",
         description_en="24 megapixel DSLR camera with an 18-55mm kit lens.",
         description_bn="১৮-৫৫mm কিট লেন্সসহ ২৪ মেগাপিক্সেল DSLR ক্যামেরা।",
         price=48500, old_price=54000, category="Cameras",
         keywords="camera ক্যামেরা kyamera dslr photo ছবি lens লেন্স",
         image_url="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&h=600&q=80", stock=5),
]


def seed_categories(db: Session):
    """First run only: build the categories table from the categories the
    products already use, so the admin panel starts with the real list."""
    if db.query(models.Category).count() == 0:
        names = sorted({p.category for p in db.query(models.Product).all()})
        for name in names:
            if name:
                db.add(models.Category(name=name))
        db.commit()


def seed_products(db: Session):
    if db.query(models.Product).count() == 0:
        for data in SAMPLE_PRODUCTS:
            db.add(models.Product(**data))
        db.commit()
        return
    # The first version used picsum placeholder URLs, which serve RANDOM
    # photos (a bridge for a phone, a forest for a speaker). Refresh the
    # image of every existing sample product (matched by name) so old
    # databases heal themselves on the next deploy.
    changed = False
    for data in SAMPLE_PRODUCTS:
        row = (
            db.query(models.Product)
            .filter(models.Product.name_en == data["name_en"])
            .first()
        )
        if row and row.image_url != data["image_url"]:
            row.image_url = data["image_url"]
            changed = True
    if changed:
        db.commit()


ANNOUNCEMENT_DEFAULTS = {
    "announcement_enabled": "1",
    "announcement_en": "Get 10% off with code WELCOME10",
    "announcement_bn": "WELCOME10 কোডে ১০% ছাড়",
}


def seed_settings(db: Session):
    """First run only: default announcement-bar settings. Existing values
    (edited by the owner in the admin panel) are never overwritten."""
    for key, value in ANNOUNCEMENT_DEFAULTS.items():
        if db.query(models.SiteSetting).filter(models.SiteSetting.key == key).first() is None:
            db.add(models.SiteSetting(key=key, value=value))
    db.commit()
