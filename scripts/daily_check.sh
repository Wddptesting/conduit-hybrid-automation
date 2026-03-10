#!/bin/bash

# Daily check script for Conduit Hybrid Automation tests
# This script runs Playwright tests and handles error reporting

# Navigate to the project directory
cd ~/Documents/AI-Lab/projects/conduit-hybrid-automation/

# Check if tests were already run today
LAST_RUN_FILE="scripts/.last_run"
TODAY=$(date +%Y-%m-%d)

if [ -f "$LAST_RUN_FILE" ]; then
    LAST_RUN_DATE=$(cat "$LAST_RUN_FILE")
    if [ "$LAST_RUN_DATE" = "$TODAY" ]; then
        echo "Tests already ran today ($TODAY). Skipping..."
        exit 0
    fi
fi

# Update the last run date
echo "$TODAY" > "$LAST_RUN_FILE"
echo "Running Conduit Hybrid Automation tests..."
npx playwright test

# Capture the exit code
TEST_EXIT_CODE=$?

# Check if tests failed
if [ $TEST_EXIT_CODE -ne 0 ]; then
    echo "Tests failed with exit code: $TEST_EXIT_CODE"
    echo "Generating error report..."
    
    # Create error report with failed tests information
    echo "=== CONDUIT HYBRID AUTOMATION TEST FAILURE REPORT ===" > ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "Date: $(date)" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "Exit Code: $TEST_EXIT_CODE" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "Failed tests detected. Please check the Playwright test output above for details." >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "For detailed failure information, check the playwright-report directory in the project." >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "To view the full test report locally:" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "cd ~/Documents/AI-Lab/projects/conduit-hybrid-automation/" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "npx playwright show-report" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "Note: This project includes Docker support for consistent visual regression testing." >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "To run tests in Docker environment:" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    echo "docker-compose up --build" >> ~/Desktop/CONDUIT_ERROR_REPORT.txt
    
    echo "Error report saved to ~/Desktop/CONDUIT_ERROR_REPORT.txt"
else
    echo "All tests passed successfully!"
    
    # Remove old error report if it exists
    if [ -f ~/Desktop/CONDUIT_ERROR_REPORT.txt ]; then
        rm ~/Desktop/CONDUIT_ERROR_REPORT.txt
        echo "Old CONDUIT_ERROR_REPORT.txt removed from Desktop"
    else
        echo "No existing CONDUIT_ERROR_REPORT.txt found on Desktop"
    fi
fi

echo "Daily check completed."