#!/usr/bin/env python3
"""
AlertRx Backend API Testing Suite
Tests all core functionality including authentication, ML predictions, and email alerts
"""

import requests
import json
import sys
import time
from datetime import datetime
from typing import Dict, Any, Optional

class AlertRxAPITester:
    def __init__(self, base_url: str = "https://medialert-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test data
        self.test_email = f"test_user_{int(time.time())}@example.com"
        self.test_password = "TestPassword123!"
        self.test_user_data = {
            "email": self.test_email,
            "password": self.test_password,
            "full_name": "Test User",
            "phone": "+1234567890",
            "role": "patient"
        }

    def log_result(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}: PASSED")
        else:
            print(f"❌ {test_name}: FAILED - {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    expected_status: int = 200) -> tuple[bool, Dict]:
        """Make HTTP request with error handling"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            success = response.status_code == expected_status
            
            try:
                response_data = response.json()
            except:
                response_data = {"status_code": response.status_code, "text": response.text}

            return success, response_data

        except requests.exceptions.Timeout:
            return False, {"error": "Request timeout"}
        except requests.exceptions.ConnectionError:
            return False, {"error": "Connection error"}
        except Exception as e:
            return False, {"error": str(e)}

    def test_health_check(self):
        """Test if API is accessible"""
        try:
            response = requests.get(f"{self.base_url}/docs", timeout=10)
            success = response.status_code == 200
            self.log_result("API Health Check", success, 
                          "" if success else f"Status: {response.status_code}")
        except Exception as e:
            self.log_result("API Health Check", False, str(e))

    def test_user_signup(self):
        """Test user registration"""
        success, response = self.make_request('POST', 'auth/signup', self.test_user_data)
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            self.log_result("User Signup", True, f"User ID: {self.user_id}")
        else:
            self.log_result("User Signup", False, 
                          response.get('detail', 'Unknown error'), response)

    def test_user_login(self):
        """Test user authentication"""
        login_data = {
            "email": self.test_email,
            "password": self.test_password
        }
        
        success, response = self.make_request('POST', 'auth/login', login_data)
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.log_result("User Login", True, "Authentication successful")
        else:
            self.log_result("User Login", False, 
                          response.get('detail', 'Unknown error'), response)

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.make_request('GET', 'auth/me')
        
        if success and 'email' in response:
            self.log_result("Get Current User", True, f"Email: {response['email']}")
        else:
            self.log_result("Get Current User", False, 
                          response.get('detail', 'Unknown error'), response)

    def test_get_symptoms(self):
        """Test getting available symptoms"""
        success, response = self.make_request('GET', 'symptoms')
        
        if success and isinstance(response, list) and len(response) > 0:
            self.log_result("Get Symptoms", True, f"Found {len(response)} symptoms")
            return response
        else:
            self.log_result("Get Symptoms", False, 
                          "No symptoms returned or invalid format", response)
            return []

    def test_emergency_contact_creation(self):
        """Test creating emergency contact"""
        contact_data = {
            "name": "Emergency Contact Test",
            "email": "emergency@example.com",
            "phone": "+1987654321",
            "relationship": "friend"
        }
        
        success, response = self.make_request('POST', 'emergency-contacts', contact_data, 200)
        
        if success and 'id' in response:
            self.log_result("Create Emergency Contact", True, f"Contact ID: {response['id']}")
            return response['id']
        else:
            self.log_result("Create Emergency Contact", False, 
                          response.get('detail', 'Unknown error'), response)
            return None

    def test_get_emergency_contacts(self):
        """Test getting emergency contacts"""
        success, response = self.make_request('GET', 'emergency-contacts')
        
        if success and isinstance(response, list):
            self.log_result("Get Emergency Contacts", True, f"Found {len(response)} contacts")
            return response
        else:
            self.log_result("Get Emergency Contacts", False, 
                          "Invalid response format", response)
            return []

    def test_symptom_logging_low_risk(self):
        """Test logging low-risk symptoms"""
        symptom_data = {
            "symptoms": [
                {"name": "Headache", "severity": 2, "notes": "Mild headache"},
                {"name": "Fatigue", "severity": 3, "notes": "Slightly tired"}
            ],
            "additional_notes": "Feeling okay overall"
        }
        
        success, response = self.make_request('POST', 'symptoms/log', symptom_data, 200)
        
        if success and 'risk_level' in response:
            risk_level = response['risk_level']
            prediction = response.get('emergency_prediction', 0)
            self.log_result("Log Low-Risk Symptoms", True, 
                          f"Risk: {risk_level}, Prediction: {prediction:.2%}")
            return response['id']
        else:
            self.log_result("Log Low-Risk Symptoms", False, 
                          response.get('detail', 'Unknown error'), response)
            return None

    def test_symptom_logging_high_risk(self):
        """Test logging high-risk symptoms that should trigger alerts"""
        symptom_data = {
            "symptoms": [
                {"name": "Chest Pain", "severity": 9, "notes": "Severe chest pain"},
                {"name": "Difficulty Breathing", "severity": 8, "notes": "Hard to breathe"},
                {"name": "High Heart Rate", "severity": 9, "notes": "Racing heart"},
                {"name": "Dizziness", "severity": 7, "notes": "Very dizzy"}
            ],
            "additional_notes": "Emergency situation - severe symptoms"
        }
        
        success, response = self.make_request('POST', 'symptoms/log', symptom_data, 200)
        
        if success and 'risk_level' in response:
            risk_level = response['risk_level']
            prediction = response.get('emergency_prediction', 0)
            alert_sent = response.get('alert_sent', False)
            
            # Check if high risk was detected
            is_high_risk = risk_level in ['high', 'critical']
            self.log_result("Log High-Risk Symptoms", is_high_risk, 
                          f"Risk: {risk_level}, Prediction: {prediction:.2%}, Alert: {alert_sent}")
            return response['id']
        else:
            self.log_result("Log High-Risk Symptoms", False, 
                          response.get('detail', 'Unknown error'), response)
            return None

    def test_get_symptom_logs(self):
        """Test getting symptom history"""
        success, response = self.make_request('GET', 'symptom-logs')
        
        if success and isinstance(response, list):
            self.log_result("Get Symptom Logs", True, f"Found {len(response)} logs")
            return response
        else:
            self.log_result("Get Symptom Logs", False, 
                          "Invalid response format", response)
            return []

    def test_ml_prediction_accuracy(self):
        """Test ML model predictions with various symptom combinations"""
        test_cases = [
            {
                "name": "No symptoms",
                "symptoms": [],
                "expected_risk": "low"
            },
            {
                "name": "Mild symptoms",
                "symptoms": [
                    {"name": "Headache", "severity": 2},
                    {"name": "Fatigue", "severity": 3}
                ],
                "expected_risk": "low"
            },
            {
                "name": "Severe emergency symptoms",
                "symptoms": [
                    {"name": "Chest Pain", "severity": 10},
                    {"name": "Difficulty Breathing", "severity": 9},
                    {"name": "High Heart Rate", "severity": 9},
                    {"name": "High Blood Pressure", "severity": 8}
                ],
                "expected_risk": ["high", "critical"]
            }
        ]
        
        correct_predictions = 0
        total_predictions = len(test_cases)
        
        for case in test_cases:
            symptom_data = {
                "symptoms": case["symptoms"],
                "additional_notes": f"ML test case: {case['name']}"
            }
            
            success, response = self.make_request('POST', 'symptoms/log', symptom_data, 200)
            
            if success and 'risk_level' in response:
                predicted_risk = response['risk_level']
                expected = case['expected_risk']
                
                if isinstance(expected, list):
                    is_correct = predicted_risk in expected
                else:
                    is_correct = predicted_risk == expected
                
                if is_correct:
                    correct_predictions += 1
                
                print(f"  ML Test '{case['name']}': Expected {expected}, Got {predicted_risk} {'✓' if is_correct else '✗'}")
        
        accuracy = correct_predictions / total_predictions
        self.log_result("ML Prediction Accuracy", accuracy >= 0.6, 
                      f"Accuracy: {accuracy:.1%} ({correct_predictions}/{total_predictions})")

    def test_duplicate_signup(self):
        """Test duplicate email signup prevention"""
        success, response = self.make_request('POST', 'auth/signup', self.test_user_data, 400)
        
        expected_error = success and 'already registered' in response.get('detail', '').lower()
        self.log_result("Duplicate Signup Prevention", expected_error, 
                      response.get('detail', 'No error message'))

    def test_invalid_login(self):
        """Test invalid login credentials"""
        invalid_data = {
            "email": self.test_email,
            "password": "wrongpassword"
        }
        
        success, response = self.make_request('POST', 'auth/login', invalid_data, 401)
        
        expected_error = success and 'invalid' in response.get('detail', '').lower()
        self.log_result("Invalid Login Rejection", expected_error, 
                      response.get('detail', 'No error message'))

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting AlertRx API Test Suite")
        print("=" * 50)
        
        # Basic connectivity
        self.test_health_check()
        
        # Authentication flow
        self.test_user_signup()
        self.test_user_login()
        self.test_get_current_user()
        
        # Core functionality
        self.test_get_symptoms()
        self.test_emergency_contact_creation()
        self.test_get_emergency_contacts()
        
        # Symptom logging and ML predictions
        self.test_symptom_logging_low_risk()
        self.test_symptom_logging_high_risk()
        self.test_get_symptom_logs()
        self.test_ml_prediction_accuracy()
        
        # Error handling
        self.test_duplicate_signup()
        self.test_invalid_login()
        
        # Results summary
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        print(f"✅ Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = AlertRxAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n⚠️ Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Test suite crashed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())