#!/bin/bash

# 1. Uistíme sa, že Docker beží
echo "🚀 Kontrolujem Docker..."
docker-compose up -d

# 2. Vyčistíme test-output adresár ak existuje
echo "🧹 Vyčisťujem test-output adresár..."
rm -rf test-output
mkdir test-output
chmod 755 test-output

# 3. Spustíme testy s aktualizáciou snímok
echo "📸 Spúšťam Playwright testy s aktualizáciou snímok..."
npx playwright test --update-snapshots

# 4. Zobrazíme report (voliteľné)
# npx playwright show-report