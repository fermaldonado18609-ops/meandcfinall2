$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 8000)
try {
    $listener.Start()
    Write-Host 'Me & My Love esta disponible en http://localhost:8000/' -ForegroundColor Magenta
    Write-Host 'Deja esta ventana abierta mientras uses la pagina.' -ForegroundColor Cyan
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $stream.ReadTimeout = 5000
            $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
            while ($true) { $header = $reader.ReadLine(); if ([string]::IsNullOrEmpty($header)) { break } }
            $parts = $requestLine.Split(' ')
            $path = if ($parts.Length -ge 2) { [Uri]::UnescapeDataString(($parts[1] -split '\?')[0].TrimStart('/')) } else { '' }
            if ([string]::IsNullOrWhiteSpace($path)) { $path = 'index.html' }
            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $path))
            if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
                $status = '403 Forbidden'; $body = [System.Text.Encoding]::UTF8.GetBytes('Forbidden'); $mime = 'text/plain; charset=utf-8'
            } elseif (Test-Path -LiteralPath $fullPath -PathType Leaf) {
                $body = [System.IO.File]::ReadAllBytes($fullPath)
                $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
                $mime = switch ($ext) {
                    '.html' { 'text/html; charset=utf-8' }
                    '.css'  { 'text/css; charset=utf-8' }
                    '.js'   { 'application/javascript; charset=utf-8' }
                    '.json' { 'application/json; charset=utf-8' }
                    '.svg'  { 'image/svg+xml' }
                    '.png'  { 'image/png' }
                    '.jpg'  { 'image/jpeg' }
                    '.jpeg' { 'image/jpeg' }
                    '.gif'  { 'image/gif' }
                    '.webp' { 'image/webp' }
                    '.ico'  { 'image/x-icon' }
                    default { 'application/octet-stream' }
                }
                $status = '200 OK'
            } else {
                $status = '404 Not Found'; $body = [System.Text.Encoding]::UTF8.GetBytes('Not found'); $mime = 'text/plain; charset=utf-8'
            }
            $head = "HTTP/1.1 $status`r`nContent-Type: $mime`r`nContent-Length: $($body.Length)`r`nConnection: close`r`nAccess-Control-Allow-Origin: *`r`n`r`n"
            $headBytes = [System.Text.Encoding]::ASCII.GetBytes($head)
            $stream.Write($headBytes, 0, $headBytes.Length)
            $stream.Write($body, 0, $body.Length)
            $stream.Flush()
        } catch {
            Write-Host "Error atendiendo una solicitud: $($_.Exception.Message)" -ForegroundColor Yellow
        } finally {
            if ($reader) { $reader.Dispose(); $reader = $null }
            $client.Close()
        }
    }
} catch {
    Write-Host "No se pudo iniciar el servidor: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Si el puerto 8000 ya esta ocupado, cerra la otra ventana del servidor.' -ForegroundColor Yellow
    Read-Host 'Presiona Enter para cerrar'
} finally {
    $listener.Stop()
}
