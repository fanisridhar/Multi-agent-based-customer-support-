/**
 * Script to seed the knowledge base with sample data
 * Run: node scripts/seed-knowledge-base.js
 */

const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000';

const sampleKnowledgeBase = [
  // FAQ Items
  {
    title: 'What is your refund policy?',
    content: 'We offer a 30-day money-back guarantee on all purchases. To request a refund, go to your account settings, select the order, and click "Request Refund". Refunds are processed within 5-7 business days.',
    agentType: 'faq',
    category: 'billing',
  },
  {
    title: 'How do I create an account?',
    content: 'To create an account, click the "Sign Up" button on our homepage. Enter your email address, create a password, and verify your email through the confirmation link we send you.',
    agentType: 'faq',
    category: 'account',
  },
  {
    title: 'What payment methods do you accept?',
    content: 'We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers. All payments are processed securely through our encrypted payment gateway.',
    agentType: 'faq',
    category: 'billing',
  },
  {
    title: 'How do I cancel my subscription?',
    content: 'To cancel your subscription, go to Settings > Subscription > Cancel Subscription. You can cancel at any time, and your subscription will remain active until the end of the current billing period.',
    agentType: 'faq',
    category: 'account',
  },
  // Troubleshooting Items
  {
    title: 'Cannot log in to my account',
    content: 'If you cannot log in, try these steps: 1) Clear your browser cache and cookies, 2) Ensure you are using the correct email and password, 3) Check if Caps Lock is enabled, 4) Try resetting your password using the "Forgot Password" link, 5) If the issue persists, try using a different browser or incognito mode.',
    agentType: 'troubleshooting',
    category: 'authentication',
  },
  {
    title: 'Password reset not working',
    content: 'If password reset emails are not arriving: 1) Check your spam/junk folder, 2) Verify the email address is correct, 3) Wait a few minutes and check again, 4) Ensure your email provider is not blocking our emails, 5) Try requesting a new reset link. If issues persist, contact support.',
    agentType: 'troubleshooting',
    category: 'authentication',
  },
  {
    title: 'Page loading slowly or not loading',
    content: 'If pages are loading slowly: 1) Check your internet connection, 2) Clear browser cache, 3) Disable browser extensions that might interfere, 4) Try a different browser, 5) Restart your router/modem, 6) Check if other websites are loading normally. If the problem continues, it may be a server issue - contact support.',
    agentType: 'troubleshooting',
    category: 'performance',
  },
  {
    title: 'Error message when submitting form',
    content: 'If you see an error when submitting a form: 1) Check that all required fields are filled, 2) Verify email format is correct, 3) Ensure file uploads are within size limits, 4) Check that special characters are allowed, 5) Try refreshing the page and submitting again, 6) Clear browser cache and try again.',
    agentType: 'troubleshooting',
    category: 'forms',
  },
];

async function seedKnowledgeBase() {
  console.log('🌱 Starting knowledge base seeding...\n');

  try {
    const response = await axios.post(`${API_URL}/knowledge-base/bulk-ingest`, {
      items: sampleKnowledgeBase,
    });

    console.log(`✅ Successfully ingested ${response.data.length} items!\n`);
    console.log('Items ingested:');
    response.data.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item.title} (${item.agentType})`);
    });
  } catch (error) {
    console.error('❌ Error seeding knowledge base:', error.response?.data || error.message);
    process.exit(1);
  }
}

seedKnowledgeBase();

