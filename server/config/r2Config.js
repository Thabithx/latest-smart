const crypto = require('crypto');

function isR2Configured() {
   return Boolean(
      process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL
   );
}

function sha256Hex(data) {
   return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
   return crypto.createHmac('sha256', key).update(data).digest();
}

function getSignatureKey(secretKey, dateStamp, region, service) {
   const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
   const kRegion = hmacSha256(kDate, region);
   const kService = hmacSha256(kRegion, service);
   return hmacSha256(kService, 'aws4_request');
}

/**
 * Uploads a file buffer directly to Cloudflare R2 via S3-compatible PutObject (AWS SigV4).
 */
async function uploadToR2({ buffer, originalName, mimeType, folder = 'products', key: explicitKey }) {
   const accountId = process.env.R2_ACCOUNT_ID.trim();
   const accessKeyId = process.env.R2_ACCESS_KEY_ID.trim();
   const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY.trim();
   const bucket = process.env.R2_BUCKET_NAME.trim();
   const publicBase = process.env.R2_PUBLIC_URL.trim().replace(/\/$/, '');

   const ext = (originalName && originalName.includes('.'))
      ? originalName.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
      : 'jpg';
   const key = explicitKey || `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext || 'jpg'}`;

   const host = `${accountId}.r2.cloudflarestorage.com`;
   const canonicalUri = `/${bucket}/${key}`;
   const endpoint = `https://${host}${canonicalUri}`;

   const now = new Date();
   const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
   const dateStamp = amzDate.slice(0, 8);
   const region = 'auto';
   const service = 's3';

   const payloadHash = sha256Hex(buffer);
   const cacheControl = 'public, max-age=31536000, immutable';
   const canonicalHeaders = `cache-control:${cacheControl}\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
   const signedHeaders = 'cache-control;host;x-amz-content-sha256;x-amz-date';

   const canonicalRequest = [
      'PUT',
      canonicalUri,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash
   ].join('\n');

   const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
   const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest)
   ].join('\n');

   const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, service);
   const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

   const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

   const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
         'Host': host,
         'Content-Type': mimeType || 'application/octet-stream',
         'Cache-Control': cacheControl,
         'x-amz-date': amzDate,
         'x-amz-content-sha256': payloadHash,
         'Authorization': authorization
      },
      body: buffer
   });

   if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Cloudflare R2 upload failed (${response.status}): ${errorText}`);
   }

   return {
      url: `${publicBase}/${key}`,
      public_id: key
   };
}

module.exports = { isR2Configured, uploadToR2 };
