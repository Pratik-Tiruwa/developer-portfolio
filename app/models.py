from datetime import datetime , timezone 

from sqlalchemy import Boolean, DateTime, Integer, String, Text 
from sqlalchemy.orm import Mapped, mapped_column 

from app.database import Base 


class ContactMessage(Base): 
    __tablename__ = "contact_messages" 

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True) 
    name: Mapped[str] = mapped_column(String(100), nullable=False) 
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    subject: Mapped[str] = mapped_column(String(150), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    email_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda:datetime.now(timezone.utc), nullable=False) 

    def __repr__(self) -> str: 
        return ( 
            f"ContactMessage(id={self.id!r}, email={self.email!r}, " 
            f"subject={self.subject!r}, email_sent={self.email_sent!r})"
        )

