import sendEmail from './utils/email.js'

const info = await sendEmail({
  to: 'kemjikaobodo@gmail.com',
  subject: 'ShopCore - SendGrid Test',
  text: 'This email was sent through SendGrid from my ShopCore backend.',
  html: `
    <h1>ShopCore Email Test</h1>
    <p>Congratulations! Your backend is now connected to SendGrid.</p>
  `
})

console.log('Message ID:', info.messageId)