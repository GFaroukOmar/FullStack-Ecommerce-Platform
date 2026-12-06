from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session,joinedload

from models import Region, Country, State
from database import get_db
from pydantic import BaseModel

router = APIRouter(prefix="/admin/geo")

class CountryOut(BaseModel):
    id: int
    name: str
    iso2: Optional[str]
    class Config:
        orm_mode = True

class StateOut(BaseModel):
    id: int
    name: str
    iso2: Optional[str]
    class Config:
        orm_mode = True

class CityOut(BaseModel):
    id: int
    name: str
    class Config:
        orm_mode = True

# @geo_router.get("/countries", response_model=List[CountryOut])

@router.get("/countries/{country_id}/states", response_model=List[StateOut])
def get_states_by_country(country_id: int, db: Session = Depends(get_db)):
    states = db.query(State).filter(State.country_id == country_id).all()
    return states

# @router.get("/countries/{country_id}/states/{state_id}/cities", response_model=List[CityOut])
# def get_cities(country_id: int, state_id: int, db: Session = Depends(get_db)):
#     cities = db.query(City).filter(
#         City.country_id == country_id,
#         City.state_id == state_id
#     ).all()
#     return cities


class CountryOut(BaseModel):
    key: int  # country ID
    label: str  # country name
    code: str   # ISO2
    class Config:
        orm_mode = True

class RegionOut(BaseModel):
    key: int  # region ID
    label: str  # region name
    children: List[CountryOut] = []
    class Config:
        orm_mode = True

class StateOut(BaseModel):
    id: int
    code: str
    name: str
    countryId: int
    class Config:
        orm_mode = True


# ---------- ROUTES ----------

@router.get("/regions", response_model=List[RegionOut])
def get_regions_with_countries(db: Session = Depends(get_db)):
    regions = db.query(Region).all()
    return [
        RegionOut(
            key=region.id,
            label=region.name,
            children=[
                CountryOut(
                    key=country.id,
                    label=country.name,
                    code=country.iso2 or ""
                )
                for country in region.countries
            ]
        )
        for region in regions
    ]


@router.get("/states/")
def get_states_by_country(db: Session = Depends(get_db)):
    states = db.query(State).all()
    output: dict[int, list[StateOut]] = {}

    for state in states:
        country_id = state.country_id
        state_item = StateOut(
            id=state.id,
            code=state.iso2 or "",
            name=state.name,
            countryId=state.country_id
        )
        output.setdefault(country_id, []).append(state_item)

    return output

@router.get("/geoHiarechy")
def getHiarechy(db:Session=Depends(get_db)):
    return db.query(Region).options(
        joinedload(Region.countries)#.joinedload(Country.states),
        
    ).all()


# checkout selects
@router.get("/countries/")
def get_countries(db:Session=Depends(get_db)):
    return db.query(Country).all()

@router.get("/country/${country_id}/states")
def get_country_states(country_id:int,db:Session=Depends(get_db)):
    states = (
        db.query(State)
        .filter(State.country_id == country_id)
        .order_by(State.iso2.asc())
        .all()
    )
    return states


# @router.get("/country/{country_id}/states/{state_id}/cities")
# def get_cities_of_state_in_country(
#     country_id: int,
#     state_id: int,
#     db: Session = Depends(get_db)
# ):
#     # check if state belongs to the country
#     state = (
#         db.query(State)
#         .filter(State.id == state_id, State.country_id == country_id)
#         .first()
#     )

#     if not state:
#         return {"error": "State not found in this country"}

#     # fetch cities of that state
#     cities = (
#         db.query(City)
#         .filter(City.state_id == state_id, City.country_id == country_id)
#         .order_by(City.name.asc())
#         .all()
#     )

#     return cities