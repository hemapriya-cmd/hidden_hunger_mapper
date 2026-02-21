import requests
import sys
import json
from datetime import datetime
import os

class HiddenHungerMapperAPITester:
    def __init__(self, base_url="https://micronutrient-pro.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
        self.token = None
        self.test_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
        
        print(f"{'✅' if success else '❌'} {name}: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_base}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    details += f" | Response keys: {list(response_data.keys()) if isinstance(response_data, dict) else 'List response'}"
                except:
                    details += f" | Response: {response.text[:100]}..."
            else:
                details += f" | Error: {response.text[:200]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.text else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_register_government_user(self):
        """Test government user registration"""
        test_data = {
            "email": f"gov_test_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Government Officer",
            "role": "government",
            "area": None
        }
        
        success, response = self.run_test(
            "Register Government User",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.test_user = response['user']
            return True
        return False

    def test_register_farmer_user(self):
        """Test farmer user registration with taluk selection"""
        test_data = {
            "email": f"farmer_test_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "name": "Test Farmer",
            "role": "farmer",
            "area": "Raichur"
        }
        
        success, response = self.run_test(
            "Register Farmer User",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        return success

    def test_login(self):
        """Test login with registered user"""
        if not self.test_user:
            self.log_test("Login Test", False, "No test user available")
            return False
            
        login_data = {
            "email": self.test_user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)[0]

    def test_initialize_sample_data(self):
        """Test sample data initialization"""
        return self.run_test("Initialize Sample Data", "POST", "init-sample-data", 200)[0]

    def test_get_deficiencies(self):
        """Test getting all deficiencies"""
        success, response = self.run_test("Get All Deficiencies", "GET", "deficiencies", 200)
        
        if success and isinstance(response, list) and len(response) > 0:
            # Check that all 5 taluks are present
            taluks = [d['taluk'] for d in response]
            expected_taluks = ["Raichur", "Manvi", "Devadurga", "Sindhanur", "Lingasugur"]
            missing_taluks = [t for t in expected_taluks if t not in taluks]
            
            if missing_taluks:
                self.log_test("Verify Sample Data Completeness", False, f"Missing taluks: {missing_taluks}")
            else:
                self.log_test("Verify Sample Data Completeness", True, f"All {len(taluks)} taluks present")
        
        return success

    def test_get_taluk_deficiency(self, taluk="Raichur"):
        """Test getting specific taluk deficiency data"""
        return self.run_test(f"Get {taluk} Deficiency", "GET", f"deficiencies/{taluk}", 200)[0]

    def test_get_district_stats(self):
        """Test getting district statistics"""
        success, response = self.run_test("Get District Stats", "GET", "stats", 200)
        
        if success and response:
            # Verify stats structure
            required_fields = ['total_population', 'total_affected', 'average_iron_deficiency', 
                             'average_protein_deficiency', 'average_vitamin_a_deficiency']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_test("Verify Stats Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Verify Stats Structure", True, "All required stats fields present")
        
        return success

    def test_generate_ai_recommendations(self):
        """Test AI-powered crop recommendations"""
        test_data = {
            "taluk": "Raichur",
            "deficiency_profile": {
                "iron": 52.3,
                "protein": 38.7,
                "vitamin_a": 41.2
            }
        }
        
        print("⏳ Generating AI recommendations (may take 10-15 seconds)...")
        success, response = self.run_test(
            "Generate AI Recommendations", 
            "POST", 
            "recommendations", 
            200, 
            data=test_data
        )
        
        if success and response:
            # Check response structure
            if 'recommendations' in response and 'nutrient_rich_crops' in response:
                self.log_test("AI Response Structure", True, f"Contains recommendations and {len(response.get('nutrient_rich_crops', []))} crops")
            else:
                self.log_test("AI Response Structure", False, "Missing recommendations or crops list")
                
        return success

    def test_get_recommendations(self, taluk="Raichur"):
        """Test getting saved recommendations"""
        return self.run_test(f"Get {taluk} Recommendations", "GET", f"recommendations/{taluk}", 200)[0]

    def test_invalid_credentials(self):
        """Test invalid login credentials"""
        invalid_data = {
            "email": "nonexistent@test.com",
            "password": "wrongpassword"
        }
        
        success = self.run_test(
            "Invalid Login Credentials",
            "POST",
            "auth/login",
            401,
            data=invalid_data
        )[0]
        return success

    def test_unauthorized_access(self):
        """Test accessing protected routes without token"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success = self.run_test(
            "Unauthorized Access",
            "GET",
            "deficiencies",
            401
        )[0]
        
        # Restore token
        self.token = original_token
        return success

    def test_duplicate_email_registration(self):
        """Test registering with existing email"""
        if not self.test_user:
            return False
            
        duplicate_data = {
            "email": self.test_user['email'],
            "password": "AnotherPass123!",
            "name": "Duplicate User",
            "role": "farmer",
            "area": "Manvi"
        }
        
        return self.run_test(
            "Duplicate Email Registration",
            "POST",
            "auth/register",
            400,
            data=duplicate_data
        )[0]

    def print_summary(self):
        """Print test summary"""
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        
        print(f"\n{'='*60}")
        print(f"🎯 HIDDEN HUNGER MAPPER API TEST SUMMARY")
        print(f"{'='*60}")
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"📈 Success rate: {success_rate:.1f}%")
        print(f"🕒 Test completed: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests PASSED! Backend is working correctly.")
        else:
            print("⚠️  Some tests FAILED. Check details above.")
        
        return success_rate

def main():
    """Main test execution"""
    print("🚀 Starting Hidden Hunger Mapper API Tests...")
    print("🌐 Testing against: https://micronutrient-pro.preview.emergentagent.com")
    
    tester = HiddenHungerMapperAPITester()

    # Basic API Health
    if not tester.test_root_endpoint():
        print("❌ Root API endpoint failed, stopping tests")
        return 1

    # Authentication Tests
    if not tester.test_register_government_user():
        print("❌ Government user registration failed, stopping tests")
        return 1

    if not tester.test_register_farmer_user():
        print("❌ Farmer user registration failed")

    # Security Tests
    tester.test_invalid_credentials()
    tester.test_unauthorized_access()
    tester.test_duplicate_email_registration()

    # Data and Analytics Tests
    if not tester.test_get_current_user():
        print("❌ User authentication failed")

    if not tester.test_initialize_sample_data():
        print("❌ Sample data initialization failed")
        return 1

    if not tester.test_get_deficiencies():
        print("❌ Deficiency data retrieval failed")

    if not tester.test_get_district_stats():
        print("❌ District stats failed")

    # Test specific taluk data
    for taluk in ["Raichur", "Manvi", "Devadurga"]:
        tester.test_get_taluk_deficiency(taluk)

    # AI Recommendations Test (this is the critical feature)
    if not tester.test_generate_ai_recommendations():
        print("⚠️  AI recommendations failed - this is a core feature")

    tester.test_get_recommendations()

    # Print summary and return appropriate exit code
    success_rate = tester.print_summary()
    
    # Save test results
    os.makedirs('/app/test_reports', exist_ok=True)
    with open('/app/test_reports/backend_api_results.json', 'w') as f:
        json.dump({
            "test_summary": {
                "tests_run": tester.tests_run,
                "tests_passed": tester.tests_passed,
                "success_rate": success_rate
            },
            "test_details": tester.test_results,
            "timestamp": datetime.now().isoformat()
        }, f, indent=2)

    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())