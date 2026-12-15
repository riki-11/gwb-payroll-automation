// Email signature templates (moved from the old EmailSignatureEditor).
export const SIGNATURES: { title: string; html: string }[] = [
  {
    title: 'Griffin Williams Entertainment (Luis)',
    html: `<table style="width: 704px;">
  <tbody>
    <tr style="height: 21px;">
      <td style="height: 21px; width: 130px;" rowspan="2">
        <a href="https://www.griffinwilliamsentertainment.com/">
          <img height="75" width="140" src="https://griffinwilliamsentertainment.com/wp-content/email-signatures/GWE_Cropped_Logo_1089x579px.png" />
        </a>
      </td>
      <td style="height: 21px; width: 500px;">
        <span style="font-family:helvetica; font-size:14px">
          <b>Luis Ramon L. Yatco</b>
        </span>
        |
        <span style="font-family:helvetica; font-size:14px">
          Production Assistant <br>
        </span>
        <span style="font-family:helvetica; font-size:11px">
          +44 203 903 8758 | <a href="https://www.griffinwilliamsentertainment.com">www.griffinwilliamsentertainment.com</a>
          <br />
          Griffin Williams Entertainment Limited
          <br>
          11 Russell Gardens Mews, London, W14 8EU, United Kingdom
        </span>
      </td>
    </tr>
  </tbody>
</table>
<table style="width: 500px;">
  <tbody>
    <tr style="height: 30px;">
      <td style="height: 30px; width: 300px;" colspan="2">
        <span style="font-family:helvetica; font-size:8px">
          IMPORTANT: The contents of this email and any attachments are confidential. It is strictly
          forbidden to share any part of this message with any third party, without a written consent
          of the sender. If you received this message by mistake, please reply to this message and
          follow with its deletion, so that we can ensure such a mistake does not occur in the future.
        </span>
      </td>
    </tr>
  </tbody>
</table>`
  },
  {
    title: 'Griffin Williams Entertainment (Scott)',
    html: `<table style="width: 704px;">
  <tbody>
    <tr style="height: 21px;">
      <td style="height: 21px; width: 130px;" rowspan="2">
        <a href="https://www.griffinwilliamsentertainment.com/">
          <img height="75" width="140" src="https://griffinwilliamsentertainment.com/wp-content/email-signatures/GWE_Cropped_Logo_1089x579px.png" />
        </a>
      </td>
      <td style="height: 21px; width: 500px;">
        <span style="font-family:helvetica; font-size:14px">
          <b>Scott Garson CA(SA)</b>
        </span>
        |
        <span style="font-family:helvetica; font-size:14px">
          Head of Finance <br>
        </span>
        <span style="font-family:helvetica; font-size:11px">
          +44 203 903 8758 | <a href="https://www.griffinwilliamsentertainment.com">www.griffinwilliamsentertainment.com</a>
          <br />
          Griffin Williams Entertainment Limited
          <br>
          11 Russell Gardens Mews, London, W14 8EU, United Kingdom
        </span>
      </td>
    </tr>
  </tbody>
</table>
<table style="width: 500px;">
  <tbody>
    <tr style="height: 30px;">
      <td style="height: 30px; width: 300px;" colspan="2">
        <span style="font-family:helvetica; font-size:8px">
          IMPORTANT: The contents of this email and any attachments are confidential. It is strictly
          forbidden to share any part of this message with any third party, without a written consent
          of the sender. If you received this message by mistake, please reply to this message and
          follow with its deletion, so that we can ensure such a mistake does not occur in the future.
        </span>
      </td>
    </tr>
  </tbody>
</table>`
  },
  {
    title: 'Griffin Williams Entertainment (Generic)',
    html: `<table style="width: 704px;">
  <tbody>
    <tr style="height: 21px;">
      <td style="height: 21px; width: 130px;" rowspan="2">
        <a href="https://www.griffinwilliamsentertainment.com/">
          <img height="75" width="140" src="https://griffinwilliamsentertainment.com/wp-content/email-signatures/GWE_Cropped_Logo_1089x579px.png" />
        </a>
      </td>
      <td style="height: 21px; width: 500px;">
        <span style="font-family:helvetica; font-size:14px">
          <b>NAME</b>
        </span>
        |
        <span style="font-family:helvetica; font-size:14px">
          TITLE <br>
        </span>
        <span style="font-family:helvetica; font-size:11px">
          +44 203 903 8758 | <a href="https://www.griffinwilliamsentertainment.com">www.griffinwilliamsentertainment.com</a>
          <br />
          Griffin Williams Entertainment Limited
          <br>
          11 Russell Gardens Mews, London, W14 8EU, United Kingdom
        </span>
      </td>
    </tr>
  </tbody>
</table>
<table style="width: 500px;">
  <tbody>
    <tr style="height: 30px;">
      <td style="height: 30px; width: 300px;" colspan="2">
        <span style="font-family:helvetica; font-size:8px">
          IMPORTANT: The contents of this email and any attachments are confidential. It is strictly
          forbidden to share any part of this message with any third party, without a written consent
          of the sender. If you received this message by mistake, please reply to this message and
          follow with its deletion, so that we can ensure such a mistake does not occur in the future.
        </span>
      </td>
    </tr>
  </tbody>
</table>`
  },
];

export const DEFAULT_SIGNATURE = 'Griffin Williams Entertainment (Generic)';

// Moved from the old EmailBodyEditor template.
export const DEFAULT_BODY = `<p>Greetings,</p>
<p>I hope this email finds you well.</p>
<p>Please find attached your payslip.</p>
<p>For security reasons your payslip is password protected. Your password is your date of birth using the format DD-MM-YYYY.</p>
<p>For example, if your date of birth is 28/12/1980, then your password would be 28-12-1980.</p>
<p>Please note that there seems to be a problem when attempting to open the PDF in Adobe Acrobat Reader, where the file does not open despite inputting the correct password. We recommend using Preview (on MacOS) or your web browser to view the document.</p>
<p>If your password is not accepted please let me know.</p>
<p>Best,</p>
<p>Scott</p>`;
