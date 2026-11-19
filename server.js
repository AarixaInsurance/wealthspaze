import express from 'express';
import cors from 'cors';
import multer from 'multer';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from wealthspaze directory
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS & Body Parsers
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files (if built)
app.use(express.static(path.join(__dirname, 'dist')));
app.use(express.static(__dirname));

// Multer memory storage (5MB file limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

/**
 * Format HTML table email with all partner details, credentials, and multiple ARNs
 */
function buildSignupEmailHtml(data, hasAttachment) {
  const tableStyle = 'width: 100%; border-collapse: collapse; margin-bottom: 24px; font-family: "Segoe UI", Arial, sans-serif;';
  const headerThStyle = 'background: #00234B; color: #FFFFFF; text-align: left; padding: 10px 14px; font-size: 14px; font-weight: 600;';
  const subHeaderThStyle = 'background: #0D3B75; color: #FDB813; text-align: left; padding: 8px 14px; font-size: 13px; font-weight: 600;';
  const labelTdStyle = 'width: 32%; background: #F8FAFC; color: #475569; font-weight: 600; padding: 9px 14px; border-bottom: 1px solid #E2E8F0; font-size: 13px;';
  const valTdStyle = 'background: #FFFFFF; color: #0F172A; padding: 9px 14px; border-bottom: 1px solid #E2E8F0; font-size: 13px;';

  const renderRow = (label, val) => `
    <tr>
      <td style="${labelTdStyle}">${label}</td>
      <td style="${valTdStyle}">${val ? String(val) : '<span style="color:#94a3b8;">N/A</span>'}</td>
    </tr>
  `;

  // Parse additional ARNs if present
  let additionalArns = [];
  if (data.additional_arns_json) {
    try {
      additionalArns = typeof data.additional_arns_json === 'string'
        ? JSON.parse(data.additional_arns_json)
        : data.additional_arns_json;
    } catch (e) {
      console.warn('Could not parse additional_arns_json:', e.message);
    }
  }

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="margin: 0; padding: 20px; background-color: #F1F5F9; font-family: 'Segoe UI', Arial, sans-serif;">
    <div style="max-width: 720px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 18px rgba(0, 35, 75, 0.08); border: 1px solid #E2E8F0;">
      
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #00234B 0%, #003B7A 100%); padding: 26px 30px; color: #FFFFFF;">
        <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px;">Wealth Spaze — New Partner Sign-Up Registration</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #FDB813; font-weight: 500;">
          A new partner onboarding registration has been submitted from Wealth Spaze.
        </p>
      </div>

      <div style="padding: 26px 30px;">

        <!-- 1. Personal & Contact Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">1. Personal Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Name / Customer Name', data.name)}
            ${renderRow('Date of Birth', data.dob)}
            ${renderRow('Mobile No', data.mobile_no)}
            ${renderRow('Tel Nos (Landline)', data.tel_nos)}
            ${renderRow('Email ID', `<a href="mailto:${data.email_id}" style="color:#2563EB; text-decoration:none;">${data.email_id}</a>`)}
            ${renderRow('PAN No', data.pan_no)}
            ${renderRow('RM Name', data.service_rm)}
            ${renderRow('Contact Person', data.contact_person)}
          </tbody>
        </table>

        <!-- 2. Entity & Portal Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">2. Entity &amp; Portal Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Invoice in Name of', data.invoice_name)}
            ${renderRow('Display Name on Portal', data.display_name_portal)}
            ${renderRow('Date of Enrollment / Establishment (DOE)', data.doe)}
            ${renderRow('Mailback Access Person', data.mailback_access_person)}
            ${renderRow('Address (Portfolio Reports)', data.report_address)}
          </tbody>
        </table>

        <!-- 3. Logo & Sub Domain -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">3. Logo &amp; Sub Domain</th></tr>
          </thead>
          <tbody>
            ${renderRow('Sub Domain', data.sub_domain)}
            ${renderRow('Logo Attachment', hasAttachment ? '<span style="color:#16A34A; font-weight:bold;">Attached to this email</span>' : '<span style="color:#94a3b8;">No file uploaded</span>')}
          </tbody>
        </table>

        <!-- 4. Billing Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">4. Billing Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Billing Name', data.billing_name)}
            ${renderRow('GST Number', data.gst_number)}
            ${renderRow('Date of GST Registration', data.gst_date)}
            ${renderRow('Address 1', data.address_1)}
            ${renderRow('Address 2', data.address_2)}
            ${renderRow('Address 3', data.address_3)}
            ${renderRow('State', data.state)}
            ${renderRow('City', data.city)}
            ${renderRow('Pin Code', data.pin)}
          </tbody>
        </table>

        <!-- 5. Bank Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">5. Bank Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Bank Name', data.bank_name)}
            ${renderRow('Account Number', data.account_number)}
            ${renderRow('IFSC Code', data.ifsc)}
            ${renderRow('Account Type', data.account_type)}
            ${renderRow('MICR No', data.micr_no)}
          </tbody>
        </table>

        <!-- 6. Primary ARN Details & Platform Credentials -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">6. Primary ARN Details &amp; Platform Credentials</th></tr>
          </thead>
          <tbody>
            ${renderRow('ARN No', data.arn_no)}
            ${renderRow('EUIN (Preferred)', data.euin)}
            ${renderRow('Company Name', data.company_name)}
            ${renderRow('From Date', data.from_date)}
            ${renderRow('To Date', data.to_date)}

            <tr><th colspan="2" style="${subHeaderThStyle}">NSE API Credentials</th></tr>
            ${renderRow('Login User ID', data.nse_login_user_id)}
            ${renderRow('Member Code', data.nse_member_code)}
            ${renderRow('API Secret', data.nse_api_secret)}
            ${renderRow('Member License Key', data.nse_member_license_key)}

            <tr><th colspan="2" style="${subHeaderThStyle}">BSE MFD API Credentials</th></tr>
            ${renderRow('BSE MFD API Username', data.bse_mfd_username)}
            ${renderRow('BSE MFD MemberID', data.bse_mfd_member_id)}
            ${renderRow('BSE MFD API Password', data.bse_mfd_password)}

            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS (FundsNet) Credentials</th></tr>
            ${renderRow('FundsNet Login ID', data.fundsnet_login_id)}
            ${renderRow('FundsNet Password', data.fundsnet_password)}
            ${renderRow('FundsNet Security Answer', data.fundsnet_security_answer)}

            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS (Edge360) Credentials</th></tr>
            ${renderRow('Edge360 Login ID', data.edge360_login_id)}
            ${renderRow('Edge360 Password', data.edge360_password)}
            ${renderRow('Edge360 Security Answer', data.edge360_security_answer)}
          </tbody>
        </table>

        <!-- Additional ARNs if any added via modal -->
        ${additionalArns.length > 0 ? additionalArns.map((arn, idx) => `
          <table style="${tableStyle}">
            <thead>
              <tr><th colspan="2" style="${headerThStyle}">Additional ARN #${idx + 2} (${arn.arn_no || 'ARN'})</th></tr>
            </thead>
            <tbody>
              ${renderRow('ARN No', arn.arn_no)}
              ${renderRow('EUIN', arn.euin)}
              ${renderRow('Company Name', arn.company_name)}
              ${renderRow('From Date', arn.from_date)}
              ${renderRow('To Date', arn.to_date)}
              <tr><th colspan="2" style="${subHeaderThStyle}">Exchange &amp; Platform Credentials</th></tr>
              ${renderRow('NSE Login User ID', arn.nse_login_user_id)}
              ${renderRow('NSE Member Code', arn.nse_member_code)}
              ${renderRow('NSE API Secret', arn.nse_api_secret)}
              ${renderRow('NSE Member License Key', arn.nse_member_license_key)}
              ${renderRow('BSE Username', arn.bse_mfd_username)}
              ${renderRow('BSE MemberID', arn.bse_mfd_member_id)}
              ${renderRow('BSE Password', arn.bse_mfd_password)}
              ${renderRow('FundsNet Login ID', arn.fundsnet_login_id)}
              ${renderRow('FundsNet Password', arn.fundsnet_password)}
              ${renderRow('Edge360 Login ID', arn.edge360_login_id)}
              ${renderRow('Edge360 Password', arn.edge360_password)}
            </tbody>
          </table>
        `).join('') : ''}

        <!-- 7. RTA Mailback Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">7. RTA Mailback Details</th></tr>
          </thead>
          <tbody>
            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS Mailback</th></tr>
            ${renderRow('CAMS Mailback Email', data.cams_mailback_email)}

            <tr><th colspan="2" style="${subHeaderThStyle}">Karvy (KFintech) Mailback</th></tr>
            ${renderRow('Karvy Mailback Email', data.karvy_mailback_email)}
            ${renderRow('Karvy User ID', data.karvy_mailback_userid)}
            ${renderRow('Karvy Password', data.karvy_mailback_password)}
          </tbody>
        </table>

        <div style="font-size: 11px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 14px; text-align: right;">
          Submitted at: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
        </div>
      </div>
    </div>
  </body>
  </html>
  `;
}

/**
 * Sign-Up Handler Endpoint
 * POST /api/signup
 */
app.post('/api/signup', upload.single('logo'), async (req, res) => {
  try {
    const body = req.body || {};
    const file = req.file || null;

    // Validate mandatory fields (RM name is optional!)
    const requiredFields = [
      { field: 'name', label: 'Name / Customer Name' },
      { field: 'dob', label: 'Date of Birth' },
      { field: 'mobile_no', label: 'Mobile No' },
      { field: 'email_id', label: 'Email ID' },
      { field: 'pan_no', label: 'PAN No' },
      { field: 'arn_no', label: 'ARN No' },
      { field: 'euin', label: 'EUIN' },
      { field: 'company_name', label: 'Company Name' },
      { field: 'from_date', label: 'From date' },
      { field: 'to_date', label: 'To date' }
    ];

    const missing = [];
    for (const item of requiredFields) {
      if (!body[item.field] || String(body[item.field]).trim() === '') {
        missing.push(item.label);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        status: 0,
        message: `Please fill all required fields: ${missing.join(', ')}`
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email_id.trim())) {
      return res.status(400).json({
        status: 0,
        message: 'Please provide a valid email address.'
      });
    }

    // File validation if provided
    if (file) {
      const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
      if (!allowedMime.includes(file.mimetype)) {
        return res.status(400).json({
          status: 0,
          message: 'Only image files (PNG, JPG, JPEG, WEBP, SVG) are allowed for the logo.'
        });
      }
    }

    // SMTP Configuration check
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASSWORD;
    const recipientEmail = process.env.SIGNUP_NOTIFICATION_EMAIL || smtpUser;

    if (!smtpUser || !smtpPass) {
      console.warn('[WealthSpaze] SMTP_USER or SMTP_PASSWORD not set in wealthspaze/.env');
      return res.status(500).json({
        status: 0,
        message: 'SMTP credentials are not configured in wealthspaze/.env. Please configure SMTP_USER and SMTP_PASSWORD.'
      });
    }

    // Setup Nodemailer Transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_SERVER || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT, 10) || 465,
      secure: process.env.SMTP_SECURE !== 'false',
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });

    // Prepare attachments
    const attachments = [];
    if (file) {
      attachments.push({
        filename: file.originalname || 'logo.png',
        content: file.buffer,
        contentType: file.mimetype || 'image/png'
      });
    }

    const mailOptions = {
      from: `"${process.env.SMTP_SENDER_NAME || 'Wealth Spaze'}" <${process.env.SMTP_SENDER_EMAIL || smtpUser}>`,
      to: recipientEmail,
      subject: `[Wealth Spaze] New Partner Registration - ${body.name.trim()} (${body.arn_no.trim()})`,
      html: buildSignupEmailHtml(body, attachments.length > 0),
      attachments: attachments
    };

    await transporter.sendMail(mailOptions);
    console.log(`[WealthSpaze] Email successfully dispatched to ${recipientEmail}`);

    return res.status(200).json({
      status: 1,
      message: 'Sign-up details submitted successfully! Details and attachment have been dispatched to your email.'
    });

  } catch (err) {
    console.error('[WealthSpaze] Error processing sign-up:', err);
    return res.status(500).json({
      status: 0,
      message: 'Failed to send sign-up email: ' + err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Wealth Spaze server is running on http://localhost:${PORT}`);
});
