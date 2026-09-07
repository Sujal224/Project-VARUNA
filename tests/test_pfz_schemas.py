"""
Unit tests for PFZ domain schemas and data integrity rules.
"""
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError

from app.schemas.pfz import (
    AdvisoryStatus,
    Coordinates,
    PfzAdvisoriesResponse,
    PfzAdvisory,
)
from app.schemas.provenance import DataType, ProvenanceMetadata


def create_valid_advisory_payload() -> dict:
    """Helper creating a fully valid official PFZ advisory dictionary."""
    return {
        "advisory_id": "incois-ap-vizag-20260908-01",
        "sector": "Andhra Pradesh",
        "landing_centre": "Visakhapatnam Fishing Harbour",
        "landing_centre_id": "flc-in-ap-01",
        "coordinates": {"latitude": 17.6868, "longitude": 83.2185},
        "boundary_polygon": [
            {"latitude": 17.65, "longitude": 83.20},
            {"latitude": 17.70, "longitude": 83.25},
        ],
        "distance_km": 26.3,
        "distance_nm": 14.2,
        "bearing_deg": 124.0,
        "direction_text": "ESE",
        "depth_meters": 64.0,
        "target_fishery": "Pelagic",
        "issued_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        "valid_from": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
        "valid_until": datetime(2026, 9, 10, 18, 0, tzinfo=timezone.utc),
        "status": AdvisoryStatus.ACTIVE,
        "narrative": "PFZ advisory issued for Visakhapatnam sector. Favourable pelagic aggregation along the 60-80m depth contour.",
        "provenance": {
            "source": "incois",
            "retrieved_at": datetime(2026, 9, 8, 8, 0, tzinfo=timezone.utc),
            "observed_at": None,
            "valid_at": datetime(2026, 9, 8, 6, 0, tzinfo=timezone.utc),
            "data_type": DataType.ADVISORY,
            "confidence": None,
        },
    }


def test_pfz_advisory_valid_instantiation():
    """Confirms that a compliant PFZ advisory model instantiates cleanly."""
    payload = create_valid_advisory_payload()
    advisory = PfzAdvisory.model_validate(payload)

    assert advisory.advisory_id == "incois-ap-vizag-20260908-01"
    assert advisory.sector == "Andhra Pradesh"
    assert advisory.landing_centre == "Visakhapatnam Fishing Harbour"
    assert advisory.coordinates.latitude == 17.6868
    assert advisory.coordinates.longitude == 83.2185
    assert advisory.distance_km == 26.3
    assert advisory.distance_nm == 14.2
    assert advisory.bearing_deg == 124.0
    assert advisory.direction_text == "ESE"
    assert advisory.depth_meters == 64.0
    assert advisory.status == AdvisoryStatus.ACTIVE
    assert advisory.provenance.source == "incois"
    assert advisory.provenance.data_type == DataType.ADVISORY
    assert advisory.provenance.confidence is None


def test_pfz_advisory_rejects_non_incois_source():
    """Asserts that official advisory schemas reject non-INCOIS source attributions."""
    payload = create_valid_advisory_payload()
    payload["provenance"]["source"] = "varuna"

    with pytest.raises(ValidationError) as exc_info:
        PfzAdvisory.model_validate(payload)

    assert "Official PFZ advisory must have canonical source='incois'" in str(exc_info.value)



def test_pfz_advisory_rejects_model_prediction_data_type():
    """Asserts that official advisory schemas reject model_prediction data types."""
    payload = create_valid_advisory_payload()
    payload["provenance"]["data_type"] = DataType.MODEL_PREDICTION

    with pytest.raises(ValidationError) as exc_info:
        PfzAdvisory.model_validate(payload)

    assert "Official PFZ advisory must have data_type=DataType.ADVISORY" in str(exc_info.value)


def test_pfz_advisory_rejects_fabricated_confidence_score():
    """Asserts that official government advisories reject numeric confidence scores."""
    payload = create_valid_advisory_payload()
    payload["provenance"]["confidence"] = 0.87

    with pytest.raises(ValidationError) as exc_info:
        PfzAdvisory.model_validate(payload)

    assert "Official INCOIS advisories do not provide numeric confidence" in str(exc_info.value)


@pytest.mark.parametrize(
    "lat,lng,is_valid",
    [
        (0.0, 0.0, True),
        (-90.0, 180.0, True),
        (90.0, -180.0, True),
        (90.1, 0.0, False),
        (-90.1, 0.0, False),
        (0.0, 180.1, False),
        (0.0, -180.1, False),
    ],
)
def test_coordinates_bounds_validation(lat: float, lng: float, is_valid: bool):
    """Verifies strict boundary checks on coordinates."""
    if is_valid:
        coords = Coordinates(latitude=lat, longitude=lng)
        assert coords.latitude == lat
        assert coords.longitude == lng
    else:
        with pytest.raises(ValidationError):
            Coordinates(latitude=lat, longitude=lng)


def test_pfz_advisory_rejects_extra_fields():
    """Verifies that arbitrary unmodeled fields are forbidden."""
    payload = create_valid_advisory_payload()
    payload["arbitrary_field"] = "unexpected_data"

    with pytest.raises(ValidationError):
        PfzAdvisory.model_validate(payload)


def test_pfz_advisories_response_structure():
    """Verifies collection response envelope serialization."""
    advisory = PfzAdvisory.model_validate(create_valid_advisory_payload())
    now = datetime.now(timezone.utc)

    response = PfzAdvisoriesResponse(
        source="incois",
        retrieved_at=now,
        total_count=1,
        sector_filter="Andhra Pradesh",
        landing_centre_filter="flc-in-ap-01",
        status_filter="active",
        advisories=[advisory],
    )

    data = response.model_dump()
    assert data["source"] == "incois"
    assert data["total_count"] == 1
    assert data["sector_filter"] == "Andhra Pradesh"
    assert len(data["advisories"]) == 1
    assert data["advisories"][0]["advisory_id"] == "incois-ap-vizag-20260908-01"


def test_pfz_advisory_optional_distance_nm():
    """Verifies that distance_nm is optional and can be omitted."""
    payload = create_valid_advisory_payload()
    payload["distance_nm"] = None
    advisory = PfzAdvisory.model_validate(payload)
    assert advisory.distance_km == 26.3
    assert advisory.distance_nm is None


def test_pfz_advisory_rejects_inconsistent_distances():
    """Verifies that widely divergent distance_km and distance_nm values raise ValidationError."""
    payload = create_valid_advisory_payload()
    payload["distance_km"] = 100.0
    payload["distance_nm"] = 10.0  # 10 NM is ~18.52 km, far from 100 km

    with pytest.raises(ValidationError) as exc_info:
        PfzAdvisory.model_validate(payload)

    assert "diverge beyond acceptable conversion tolerance" in str(exc_info.value)


def test_pfz_advisory_requires_explicit_status():
    """Verifies that status cannot be omitted (no implicit assumption of active status)."""
    payload = create_valid_advisory_payload()
    del payload["status"]

    with pytest.raises(ValidationError):
        PfzAdvisory.model_validate(payload)


@pytest.mark.parametrize("invalid_source", ["INCOIS", "Incois", "incois_api", "varuna", "imd"])
def test_pfz_advisory_strict_source_case_and_naming(invalid_source: str):
    """Verifies that only exact canonical lowercase 'incois' is accepted."""
    payload = create_valid_advisory_payload()
    payload["provenance"]["source"] = invalid_source

    with pytest.raises(ValidationError) as exc_info:
        PfzAdvisory.model_validate(payload)

    assert "Official PFZ advisory must have canonical source='incois'" in str(exc_info.value)
