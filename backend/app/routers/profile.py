from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.profile import ProfilePhotoUpdate, ProfileResponse, ProfileUpdate, ProfileLinksUpdate

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/me", response_model=ProfileResponse)
def get_profile(user: User = Depends(get_current_user)):
    return user


@router.put("/photo", response_model=ProfileResponse)
def update_profile_photo(payload: ProfilePhotoUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.profile_photo = payload.profile_photo
    db.commit()
    db.refresh(user)
    return user


@router.put("/links", response_model=ProfileLinksUpdate)
def update_links(payload: ProfileLinksUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.profile_links = [{"label": link.label.strip(), "url": str(link.url)} for link in payload.profile_links if link.label.strip()]
    db.commit()
    return {"profile_links": user.profile_links}


@router.put("/me", response_model=ProfileResponse)
def update_profile(payload: ProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.name = payload.name.strip()
    user.preferred_location = payload.preferred_location.strip()
    user.target_role = payload.target_role.strip()
    user.coding_level = payload.coding_level
    user.experience_level = payload.experience_level
    user.preferred_job_types = list(dict.fromkeys(payload.preferred_job_types))
    user.graduation_year = payload.graduation_year
    user.skills = list(dict.fromkeys(skill.strip() for skill in payload.skills if skill.strip()))
    user.profile_photo = payload.profile_photo
    if payload.profile_links is not None:
        user.profile_links = [{"label": link.label.strip(), "url": str(link.url)} for link in payload.profile_links if link.label.strip()]
    db.commit()
    db.refresh(user)
    return user
