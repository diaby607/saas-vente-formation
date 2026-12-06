import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules enforces default-deny safety net', () => {
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules validates all 9 blueprint collections', () => {
  const collections = [
    'users',
    'children',
    'categories',
    'schoolLevels',
    'courses',
    'trainers',
    'trainerInvites',
    'teacherApplications',
    'enrollments',
    'sessions',
    'certificates',
    'notifications',
    'settings',
  ];
  for (const col of collections) {
    assert.ok(rules.includes(`match /${col}/`), `Missing rules for ${col}`);
  }
});

test('firestore.rules enforces email_verified for admin and prevents blanket signed-in list on PII', () => {
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(!/allow list:\s*if isSignedIn\(\);/.test(rules));
  assert.ok(!/allow read:\s*if isSignedIn\(\);/.test(rules));
});

test('firestore.rules includes validation blueprints and affectedKeys guards on updates', () => {
  assert.ok(rules.includes('isValidUser(incoming())'));
  assert.ok(rules.includes('isValidEnrollment(incoming())'));
  assert.ok(rules.includes('affectedKeys().hasOnly'));
  assert.ok(rules.includes('incoming().createdAt == request.time'));
});
