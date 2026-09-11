"""
In-Situ Marine Survey Data Upload Schemas
"""

from typing import List, Optional
from pydantic import BaseModel


class SurveyRecordItem(BaseModel):
    depth_m: float
    salinity_psu: float
    temperature_c: float
    turbidity_ntu: Optional[float] = None


class SurveyUploadRequest(BaseModel):
    filename: str
    records: Optional[List[SurveyRecordItem]] = None
    csv_text: Optional[str] = None
    notes: Optional[str] = None


class SurveyUploadResponse(BaseModel):
    success: bool
    dataset_id: str
    filename: str
    records_count: int
    mean_salinity_psu: float
    mean_temperature_c: float
    thermocline_depth_m: float
    secchi_turbidity_m: float
    anomaly_status: str
    uploaded_at: str
