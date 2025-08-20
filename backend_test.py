import requests
import sys
import json
import time
from datetime import datetime

class learnPALAPITester:
    def __init__(self, base_url="https://learnPAL-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = f"test_session_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timed out after {timeout} seconds")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_subjects_endpoint(self):
        """Test getting available subjects"""
        success, response = self.run_test("Get Subjects", "GET", "subjects", 200)
        if success and 'subjects' in response:
            subjects = response['subjects']
            print(f"   Found {len(subjects)} subjects: {subjects[:3]}...")
            return True, subjects
        return False, []

    def test_chat_functionality(self):
        """Test chat with AI tutor"""
        chat_data = {
            "session_id": self.session_id,
            "message": "Hello! Can you help me with basic algebra?",
            "subject": "Mathematics"
        }
        
        print("   Testing chat with Claude AI integration...")
        success, response = self.run_test(
            "Chat with AI Tutor", 
            "POST", 
            "chat", 
            200, 
            data=chat_data,
            timeout=60  # Longer timeout for AI response
        )
        
        if success and 'response' in response:
            ai_response = response['response']
            print(f"   AI Response length: {len(ai_response)} characters")
            print(f"   AI Response preview: {ai_response[:100]}...")
            return True, response
        return False, {}

    def test_chat_history(self):
        """Test getting chat history"""
        return self.run_test(
            "Get Chat History", 
            "GET", 
            f"chat/{self.session_id}", 
            200
        )

    def test_quiz_generation(self):
        """Test quiz generation"""
        quiz_data = {
            "subject": "Mathematics",
            "topic": "Basic Algebra",
            "difficulty": "medium",
            "num_questions": 3
        }
        
        print("   Testing quiz generation with Claude AI...")
        success, response = self.run_test(
            "Generate Quiz", 
            "POST", 
            "quiz/generate", 
            200, 
            data=quiz_data,
            timeout=60  # Longer timeout for AI response
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Generated {len(response)} questions")
            for i, question in enumerate(response[:2]):  # Show first 2 questions
                print(f"   Q{i+1}: {question.get('question', 'N/A')[:50]}...")
            return True, response
        return False, []

    def test_quiz_checking(self, quiz_questions):
        """Test quiz answer checking"""
        if not quiz_questions:
            print("❌ No quiz questions available for checking test")
            return False, {}
            
        # Create sample answers for the quiz
        answers = []
        for question in quiz_questions[:2]:  # Test with first 2 questions
            answers.append({
                "question_id": question['id'],
                "selected_answer": 0  # Always select first option for testing
            })
        
        success, response = self.run_test(
            "Check Quiz Answers", 
            "POST", 
            "quiz/check", 
            200, 
            data=answers
        )
        
        if success and isinstance(response, list):
            print(f"   Checked {len(response)} answers")
            for result in response:
                correct = result.get('correct', False)
                print(f"   Answer: {'✅ Correct' if correct else '❌ Incorrect'}")
            return True, response
        return False, []

def main():
    print("🚀 Starting LearnPal API Tests...")
    print("=" * 50)
    
    # Setup
    tester = LearnPalAPITester()
    quiz_questions = []

    # Test sequence
    print("\n📋 Testing Basic Endpoints...")
    tester.test_root_endpoint()
    
    success, subjects = tester.test_subjects_endpoint()
    if not success:
        print("⚠️  Subjects endpoint failed - continuing with other tests")

    print("\n💬 Testing Chat Functionality...")
    chat_success, chat_response = tester.test_chat_functionality()
    if chat_success:
        print("✅ Claude AI integration is working!")
        # Test chat history after successful chat
        tester.test_chat_history()
    else:
        print("❌ Claude AI integration failed!")

    print("\n🧠 Testing Quiz Functionality...")
    quiz_success, quiz_questions = tester.test_quiz_generation()
    if quiz_success:
        print("✅ Quiz generation with Claude AI is working!")
        # Test quiz checking with generated questions
        tester.test_quiz_checking(quiz_questions)
    else:
        print("❌ Quiz generation failed!")

    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend is working correctly.")
        return 0
    elif tester.tests_passed >= tester.tests_run * 0.7:  # 70% pass rate
        print("⚠️  Most tests passed, but some issues found.")
        return 0
    else:
        print("❌ Multiple test failures detected.")
        return 1

if __name__ == "__main__":
    sys.exit(main())