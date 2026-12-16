import assert from 'node:assert/strict'
import { validateTextFields } from '../src/forms.js'
const password = { name: 'password', type: 'text', value: '  exact password  ' }
const email = { name: 'email', type: 'email', value: ' user@example.com ', setCustomValidity() {} }
assert.equal(validateTextFields({ querySelectorAll: () => [password, email], reportValidity: () => true }), true)
assert.equal(password.value, '  exact password  ')
assert.equal(email.value, 'user@example.com')
console.log('Shown passwords preserve their exact value')
