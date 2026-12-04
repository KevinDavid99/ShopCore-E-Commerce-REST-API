import nodemailer from 'nodemailer'

let transporter

const getTransporter = async () => {
  if (transporter) return transporter

  // Use Ethereal for testing
  if (process.env.EMAIL_PROVIDER === 'ethereal') {
    const testAccount = await nodemailer.createTestAccount()

    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    })

    return transporter
  }

  // Use SendGrid for real email delivery
  if (process.env.EMAIL_PROVIDER === 'sendgrid') {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD
      }
    })

    return transporter
  }

  throw new Error('Invalid EMAIL_PROVIDER configuration')
}

const sendEmail = async (options) => {
  const mailer = await getTransporter()

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html
  }

  const info = await mailer.sendMail(mailOptions)

  if (process.env.EMAIL_PROVIDER === 'ethereal') {
    console.log('Email preview:', nodemailer.getTestMessageUrl(info))
  } else {
    console.log('Email sent through SendGrid:', info.messageId)
  }

  return info
}

export default sendEmail