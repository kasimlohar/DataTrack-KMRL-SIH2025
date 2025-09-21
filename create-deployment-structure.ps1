# Define the base path where you want to create the structure
$basePath = "D:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\"   # <-- change this to your desired location

# Define folder structure
$folders = @(
    "deployment",
    "deployment\docker",
    "deployment\kubernetes",
    "deployment\terraform",
    "deployment\scripts"
)

# Define files
$files = @(
    "deployment\docker\Dockerfile.frontend",
    "deployment\docker\Dockerfile.backend",
    "deployment\docker\Dockerfile.ai",
    "deployment\kubernetes\namespace.yaml",
    "deployment\kubernetes\frontend-deployment.yaml",
    "deployment\kubernetes\backend-deployment.yaml",
    "deployment\kubernetes\ingress.yaml",
    "deployment\terraform\main.tf",
    "deployment\terraform\variables.tf",
    "deployment\terraform\outputs.tf",
    "deployment\scripts\build.sh",
    "deployment\scripts\deploy-staging.sh",
    "deployment\scripts\deploy-production.sh"
)

# Create folders
foreach ($folder in $folders) {
    $fullPath = Join-Path $basePath $folder
    if (-Not (Test-Path $fullPath)) {
        New-Item -ItemType Directory -Path $fullPath | Out-Null
    }
}

# Create files
foreach ($file in $files) {
    $fullPath = Join-Path $basePath $file
    if (-Not (Test-Path $fullPath)) {
        New-Item -ItemType File -Path $fullPath | Out-Null
    }
}

Write-Host "✅ Deployment structure created successfully at $basePath"
