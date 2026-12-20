$report = Join-Path $PSScriptRoot "target\surefire-reports\TEST-com.blooddonorfinder.repository.DatabaseCrudTest.xml"
if (-not (Test-Path $report)) {
    throw "Backend classpath report not found: $report"
}

[xml]$xml = Get-Content $report -Raw
$classpath = $xml.testsuite.properties.property |
    Where-Object name -eq "java.class.path" |
    Select-Object -ExpandProperty value

if (-not $classpath) {
    throw "The backend classpath could not be resolved."
}

$arguments = @(
    "-cp",
    $classpath,
    "com.blooddonorfinder.BloodDonorFinderApplication",
    "--spring.profiles.active=dev",
    "--spring.main.web-application-type=servlet",
    "--spring.flyway.enabled=false",
    "--spring.jpa.hibernate.ddl-auto=create-drop"
)
$arguments += $args

& java $arguments
exit $LASTEXITCODE
