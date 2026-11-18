from sqlalchemy import select

from .db import Inspection, Page, Property, Sitemap, now
from .jobs import demo_result, offset

NAMES = ["Northstar Studio", "Urban Harvest", "Bloom Collective", "Clearwater Travel", "Atlas Commerce",
         "Evergreen Journal", "Cedar & Stone", "BrightPath Learning", "Fieldwork Digital", "Harbor Kitchen",
         "Moss & Maple", "Silverline Health", "Juniper Market", "Coastline Homes", "Summit Advisory",
         "Copper Trail", "Wildflower Press", "Bluebird Labs", "Terra Goods", "Oak & Ember",
         "Paper Lantern", "Westwind Cycling", "Riverbend Design", "Daybreak Coffee", "Saltwater Supply",
         "Lakeside Living", "Pinecone Media", "Meadow Works", "Starlight Events", "Cloudberry Books",
         "Redwood Creative", "Ironwood Tools", "Willow Wellness", "Brookside Pets", "Granite Fitness",
         "Marigold Foods", "Greenhouse Notes", "Sandstone Interiors", "Beacon Finance", "Acorn Craft",
         "Lighthouse Tech", "Orchard & Vine", "Canvas District", "Seabreeze Apparel", "Elm Street Arts",
         "Sparrow Analytics", "Mountain Thread", "Prairie Home", "Velvet Fern", "Stonebridge Research"]

def seed_sitemap(db, property_id, host):
    db.add(Sitemap(property_id=property_id, url=f"https://{host}/sitemap.xml",
                   info={"lastSubmitted": offset(-14 * 86400), "lastDownloaded": offset(-86400),
                         "type": "sitemap", "warnings": "0", "errors": "0"}, fetched=now()))

def seed(db):
    if db.scalar(select(Property.id).limit(1)):
        if not db.scalar(select(Sitemap.id).limit(1)):
            for prop in db.scalars(select(Property)):
                seed_sitemap(db, prop.id, prop.name.removeprefix("sc-domain:").removeprefix("https://").rstrip("/"))
            db.commit()
        return
    for i, name in enumerate(NAMES):
        host = name.lower().replace(" & ", "-").replace(" ", "-") + ".example"
        prop = Property(name="sc-domain:" + host if i % 4 else "https://" + host + "/",
                        permission="siteOwner" if i % 3 else "siteFullUser", synced=now())
        db.add(prop)
        db.flush()
        seed_sitemap(db, prop.id, host)
        for j in range(24 + i % 10):
            status = ["Indexed"] * 7 + ["Not indexed", "Excluded", "Uninspected", "Unknown", "Error"]
            page = Page(property_id=prop.id, url=f"https://{host}/" + (
                ["", "about/", "contact/"][j] if j < 3 else f"journal/{['field-notes','seasonal-guide','studio-update'][j%3]}-{j}/"),
                kind="Page" if j < 3 else "Post", source=f"https://{host}/sitemap.xml", status=status[(i+j)%12])
            db.add(page)
            db.flush()
            if page.status != "Uninspected":
                page.inspected = offset(-(i + j) * 7200)
                page.error = "Example API timeout" if page.status == "Error" else None
                if page.status in {"Indexed", "Not indexed", "Excluded"}:
                    page.result = demo_result(page)
                previous = "Uninspected"
                if page.status == "Indexed" and j % 4 == 0:
                    previous = "Not indexed"
                    db.add(Inspection(page_id=page.id, stamp=offset(-(i + j) * 7200 - 86400),
                                      previous="Uninspected", status=previous))
                db.add(Inspection(page_id=page.id, stamp=page.inspected, previous=previous,
                                  status=page.status, result=page.result, error=page.error))
    db.commit()

