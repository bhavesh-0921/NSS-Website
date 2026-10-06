Set-Location 'C:\Users\Dell\Music\Desktop\NSS'
Start-Process cmd -ArgumentList '/c vercel --prod --yes > C:\Users\Dell\AppData\Roaming\npm\deploy2.log 2>&1' -WorkingDirectory 'C:\Users\Dell\Music\Desktop\NSS' -WindowStyle Hidden
'deploy queued'