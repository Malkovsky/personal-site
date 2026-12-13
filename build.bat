@echo off
echo Building bilingual website...
echo.

REM Quarto will not clean output directories outside each language project.
if exist _site\en rmdir /S /Q _site\en
if exist _site\ru rmdir /S /Q _site\ru
if exist _site\talks rmdir /S /Q _site\talks

echo Rendering shared presentations...
quarto render talks || exit /b 1

echo [1/3] Rendering English version...
cd en
quarto add --no-prompt quarto-ext/fontawesome
quarto render
cd ..
echo English version complete!
echo.

echo [2/3] Rendering Russian version...
cd ru
quarto add --no-prompt quarto-ext/fontawesome
quarto render
cd ..
echo Russian version complete!
echo.

echo [3/3] Copying language selector...
copy index.html _site\index.html
xcopy images _site\images /E /I /Y
copy /Y cv.pdf _site\en\cv.pdf
echo Language selector copied!
echo.

echo ========================================
echo Build complete! 
echo English site: _site/en/index.html
echo Russian site: _site/ru/index.html
echo Language selector: _site/index.html
echo ========================================
