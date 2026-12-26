from datetime import datetime 

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator 


class ContactMessageCreate(BaseModel): 
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr = Field(..., max_length=255) 
    subject: str = Field(..., min_length=3, max_length=150)
    message: str = Field(..., min_length=10, max_length=5000)
    website: str = Field(default="", max_length=200)  # Hidden honeypot field (not stored) 
    
    @field_validator("name", "subject", "message", mode="before")
    @classmethod 
    def strip_whitespace(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value 
    
    
class ContactMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True) 
    
    id: int 
    name: str
    email: EmailStr 
    subject: str 
    message: str 
    email_sent: bool 
    created_at: datetime