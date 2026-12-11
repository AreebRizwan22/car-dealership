from django.core.validators import RegexValidator

# Chassis numbers vary a lot (17-char VINs, shorter Japanese-import chassis
# numbers like "NZE141-1234567"), so we only enforce a sane character set.
chassis_validator = RegexValidator(
    r"^[A-Za-z0-9][A-Za-z0-9\-]{3,48}[A-Za-z0-9]$",
    "Chassis number must be 5-50 characters: letters, numbers and hyphens only.",
)

registration_validator = RegexValidator(
    r"^[A-Za-z0-9][A-Za-z0-9\- ]{1,18}[A-Za-z0-9]$",
    "Registration number must be 3-20 characters: letters, numbers, spaces and hyphens only.",
)
