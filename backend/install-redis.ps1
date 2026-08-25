$client = New-Object System.Net.WebClient
$client.DownloadFile('https://github.com/tporanski/redis-windows/releases/download/redis-64bit-5.0.7/redis-x64-5.0.7.zip', 'redis.zip')
Write-Host 'Downloaded redis.zip'