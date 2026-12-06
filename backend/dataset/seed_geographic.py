# seed_geography.py
"""
Seed regions -> countries -> states from /dataset/*.json.

Run:  python seed_geography.py
"""

import json
from pathlib import Path

from sqlalchemy.orm import Session

from database import SessionLocal
from models import Region, Country, State

DATASET = Path("dataset")


def load(name: str):
    path = DATASET / name
    print(f"Loading {path} ...")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def seed_regions(db: Session, data: list):
    print(f"Seeding {len(data)} regions ...")
    for r in data:
        # skip if already present
        if db.get(Region, r["id"]):
            continue
        db.add(Region(id=r["id"], name=r["name"]))
    db.flush()


def seed_countries(db: Session, data: list):
    print(f"Seeding {len(data)} countries ...")
    for c in data:
        if db.get(Country, c["id"]):
            continue
        db.add(Country(
            id=c["id"],
            name=c["name"],
            iso2=c.get("iso2"),
            region_id=c.get("region_id"),
        ))
    db.flush()


def seed_states(db: Session, data: list):
    print(f"Seeding {len(data)} states ...")
    # bulk insert is much faster for ~5k rows
    existing = {row[0] for row in db.query(State.id).all()}
    batch = []
    for s in data:
        if s["id"] in existing:
            continue
        batch.append(State(
            id=s["id"],
            name=s["name"],
            country_id=s["country_id"],
            iso2=s.get("iso2"),
        ))
        # flush in chunks to avoid huge memory
        if len(batch) >= 500:
            db.add_all(batch)
            db.flush()
            batch.clear()
    if batch:
        db.add_all(batch)
        db.flush()


def main():
    print("=" * 60)
    print("GEOGRAPHY SEEDER")
    print("=" * 60)

    regions = load("regions.json")
    countries = load("countries.json")
    states = load("states.json")

    db: Session = SessionLocal()
    try:
        # ORDER MATTERS: regions first (countries FK to regions),
        # then countries, then states (FK to countries)
        seed_regions(db, regions)
        seed_countries(db, countries)
        seed_states(db, states)

        db.commit()
        print("\n" + "=" * 60)
        print("DONE")
        print(f"  regions   : {db.query(Region).count()}")
        print(f"  countries : {db.query(Country).count()}")
        print(f"  states    : {db.query(State).count()}")
        print("=" * 60)

    except Exception as e:
        db.rollback()
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    main()