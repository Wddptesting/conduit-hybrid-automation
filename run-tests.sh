#!/bin/bash

# Multi-App Professional Engine Test Runner
# This script runs the complete test suite with environment switching capabilities

echo "🚀 Starting Multi-App Professional Engine Test Suite..."
echo "⏰ $(date)"

# Function to show usage
show_usage() {
    echo "Usage: $0 [environment] [options]"
    echo ""
    echo "Environments:"
    echo "  conduit     - Run Conduit application tests (default)"
    echo "  fakestore   - Run FakeStore API POC tests"
    echo "  billing     - Run Billing System tests"
    echo ""
    echo "Options:"
    echo "  --help, -h  - Show this help message"
    echo "  --list      - List available environments"
    echo ""
    echo "Examples:"
    echo "  $0 conduit          # Run Conduit tests"
    echo "  $0 fakestore        # Run FakeStore POC tests"
    echo "  $0 billing          # Run Billing System tests"
    echo "  $0                  # Run default (conduit) tests"
    echo "  $0 --list           # List available environments"
}

# Function to list available environments
list_environments() {
    echo "🌍 Available Environments:"
    echo "  • conduit     - Conduit Blogging Platform (Local Development)"
    echo "  • fakestore   - FakeStore API (External Demo API)"
    echo ""
    echo "Usage: $0 [environment]"
    echo "Example: $0 fakestore"
}

# Run Playwright and print a summary taken from its JSON report.
# Returns non-zero if Playwright fails, the report is unreadable, or no test passed.
run_playwright() {
    local report_dir exit_code summary_code
    report_dir=$(mktemp -d) || return 1

    PLAYWRIGHT_JSON_OUTPUT_NAME="$report_dir/results.json" \
        npx playwright test "$@" --reporter=list,json
    exit_code=$?

    node -e '
      const fs = require("fs");
      let stats;
      try {
        stats = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).stats;
      } catch (error) {
        console.error("❌ Cannot read the Playwright report: " + error.message);
        process.exit(1);
      }
      const { expected, unexpected, flaky, skipped, duration } = stats;
      const total = expected + unexpected + flaky + skipped;
      console.log("");
      console.log("📊 Test Results (from the Playwright report):");
      console.log("   Passed:  " + expected);
      console.log("   Failed:  " + unexpected);
      console.log("   Flaky:   " + flaky + " (passed only after a retry)");
      console.log("   Skipped: " + skipped);
      console.log("   Total:   " + total);
      console.log("   Time:    " + (duration / 1000).toFixed(1) + " s");
      if (skipped > 0) {
        console.log("⚠️  " + skipped + " of " + total + " tests were skipped and verified nothing.");
      }
      if (expected + flaky === 0) {
        console.error("❌ No test passed, so nothing was verified.");
        process.exit(1);
      }
    ' "$report_dir/results.json"
    summary_code=$?

    rm -rf "$report_dir"
    [ "$exit_code" -ne 0 ] && return "$exit_code"
    return "$summary_code"
}

# Parse command line arguments
ENVIRONMENT="conduit"
while [[ $# -gt 0 ]]; do
    case $1 in
        conduit)
            ENVIRONMENT="conduit"
            shift
            ;;
        fakestore)
            ENVIRONMENT="fakeStore"
            shift
            ;;
        billing)
            ENVIRONMENT="billing"
            shift
            ;;
        --help|-h)
            show_usage
            exit 0
            ;;
        --list)
            list_environments
            exit 0
            ;;
        *)
            echo "❌ Unknown option: $1"
            echo ""
            show_usage
            exit 1
            ;;
    esac
done

# Set environment-specific configurations
if [ "$ENVIRONMENT" = "fakeStore" ]; then
    echo "🛍️  Running FakeStore API POC tests..."
    export APP_ENV="fakeStore"
    export API_BASE_URL="https://fakestoreapi.com"
    
    # Run only the multi-app POC test for FakeStore
    echo "🧪 Running FakeStore API validation..."
    run_playwright tests/multi-app-poc.spec.ts --grep "should run environment-specific tests"
    
    if [ $? -eq 0 ]; then
        echo "✅ FakeStore run finished without failures."
    else
        echo "❌ FakeStore API POC test failed"
        exit 1
    fi
    
elif [ "$ENVIRONMENT" = "conduit" ]; then
    echo "📝 Running Conduit application tests..."
    export APP_ENV="conduit"
    export API_BASE_URL="http://localhost:3000"

    # 1. Uistíme sa, že Docker beží
    echo "🚀 Kontrolujem Docker..."
    docker-compose up -d

    # 2. Vyčistíme test-output adresár ak existuje
    echo "🧹 Vyčisťujem test-output adresár..."
    rm -rf test-output
    mkdir test-output
    chmod 755 test-output

    # 3. Spustíme testy (globalSetup sa postará o seeding)
    echo "🧪 Spúšťam Conduit test suite..."
    run_playwright

    # Check the exit code
    if [ $? -eq 0 ]; then
        echo "✅ Conduit run finished without failures. Skipped tests are not verified."
    else
        echo "❌ Some Conduit tests failed. Check the output above for details."
        exit 1
    fi
    
elif [ "$ENVIRONMENT" = "billing" ]; then
    echo "💰 Running Billing System tests..."
    export APP_ENV="billing"
    export API_BASE_URL="https://script.googleusercontent.com/macros/echo?user_content_key="
    
    # Run billing-specific tests (the pattern includes billing-perfect-day.spec.ts)
    echo "🧪 Running Billing System validation..."
    run_playwright tests/billing-*.spec.ts
    
    if [ $? -eq 0 ]; then
        echo "✅ Billing run finished without failures. Skipped tests are not verified."
    else
        echo "❌ Some Billing System tests failed. Check the output above for details."
        exit 1
    fi
    
else
    echo "❌ Unknown environment: $ENVIRONMENT"
    show_usage
    exit 1
fi

echo ""
echo "🏁 Finished: $ENVIRONMENT. Only this environment was tested."
