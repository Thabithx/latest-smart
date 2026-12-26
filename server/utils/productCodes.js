const crypto = require('crypto');

function computeEan13CheckDigit(twelveDigits) {
   let sum = 0;
   for (let i = 0; i < 12; i += 1) {
      const digit = Number(twelveDigits[i]) || 0;
      sum += i % 2 === 0 ? digit : digit * 3;
   }
   return String((10 - (sum % 10)) % 10);
}

function buildSkuPrefix(productType, name) {
   const raw = `${productType || ''} ${name || ''}`.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
   const slice = raw.slice(0, 3);
   return slice.length >= 2 ? slice.padEnd(3, 'X') : 'PRD';
}

function generateCandidateSku(productType, name) {
   const prefix = buildSkuPrefix(productType, name);
   const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
   return `LS-${prefix}-${rand}`;
}

function generateCandidateBarcode() {
   // Store internal EAN-13 range (200-299 reserved for internal store barcodes)
   const nineDigits = String(crypto.randomInt(100000000, 999999999));
   const base = `200${nineDigits}`;
   return `${base}${computeEan13CheckDigit(base)}`;
}

function claimUniqueSku(preferred, usedSkus, productType, name) {
   const cleaned = String(preferred || '').trim().toUpperCase();
   if (cleaned) {
      if (!usedSkus.has(cleaned)) {
         usedSkus.add(cleaned);
         return cleaned;
      }
      for (let i = 2; i <= 99; i += 1) {
         const numbered = `${cleaned}-${i}`;
         if (!usedSkus.has(numbered)) {
            usedSkus.add(numbered);
            return numbered;
         }
      }
   }

   for (let attempt = 0; attempt < 50; attempt += 1) {
      const candidate = generateCandidateSku(productType, name);
      if (!usedSkus.has(candidate)) {
         usedSkus.add(candidate);
         return candidate;
      }
   }

   const fallback = `LS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
   usedSkus.add(fallback);
   return fallback;
}

function claimUniqueBarcode(preferred, usedBarcodes) {
   const cleaned = String(preferred || '').trim();
   if (cleaned && !usedBarcodes.has(cleaned)) {
      usedBarcodes.add(cleaned);
      return cleaned;
   }

   for (let attempt = 0; attempt < 100; attempt += 1) {
      const candidate = generateCandidateBarcode();
      if (!usedBarcodes.has(candidate)) {
         usedBarcodes.add(candidate);
         return candidate;
      }
   }

   const fallbackBase = `209${String(Date.now()).slice(-9)}`;
   const fallback = `${fallbackBase}${computeEan13CheckDigit(fallbackBase)}`;
   usedBarcodes.add(fallback);
   return fallback;
}

function collectCodesFromList(items, { excludeId = null, usedSkus = new Set(), usedBarcodes = new Set() } = {}) {
   for (const item of items) {
      if (!item || (excludeId && String(item._id) === String(excludeId))) continue;
      if (item.sku) usedSkus.add(String(item.sku).trim().toUpperCase());
      if (item.barcode) usedBarcodes.add(String(item.barcode).trim());
      if (Array.isArray(item.variants)) {
         for (const v of item.variants) {
            if (v?.sku) usedSkus.add(String(v.sku).trim().toUpperCase());
            if (v?.barcode) usedBarcodes.add(String(v.barcode).trim());
         }
      }
   }
   return { usedSkus, usedBarcodes };
}

function normalizeSizeChartData(raw) {
   if (!raw || typeof raw !== 'object') {
      return { unit: 'cm', fitNote: '', columns: [], rows: [] };
   }
   const unit = raw.unit === 'in' ? 'in' : 'cm';
   const fitNote = String(raw.fitNote || '').trim();
   const columns = Array.isArray(raw.columns)
      ? raw.columns.map((c) => String(c || '').trim()).filter(Boolean)
      : [];
   const rows = Array.isArray(raw.rows)
      ? raw.rows
         .map((row) => ({
            size: String(row?.size || '').trim(),
            values: columns.map((_, idx) => String(row?.values?.[idx] ?? '').trim())
         }))
         .filter((row) => row.size || row.values.some(Boolean))
      : [];

   return { unit, fitNote, columns, rows };
}

function prepareProductPayload(payload, { usedSkus = new Set(), usedBarcodes = new Set(), isCreate = false, fallbackSku = '' } = {}) {
   const next = { ...payload };

   // The form may send back the whole launch it was given, or '' for none
   if (next.launch !== undefined) next.launch = next.launch?._id || next.launch || null;

   if (isCreate || next.sku !== undefined) {
      next.sku = claimUniqueSku(next.sku, usedSkus, next.productType, next.name);
   }

   if (isCreate || next.barcode !== undefined) {
      next.barcode = claimUniqueBarcode(next.barcode, usedBarcodes);
   }

   if (Array.isArray(next.variants)) {
      const parentSku = next.sku || fallbackSku || claimUniqueSku('', usedSkus, next.productType, next.name);
      next.variants = next.variants.map((variant, idx) => {
         const sizeToken = String(variant?.size || idx + 1)
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase() || `V${idx + 1}`;
         const preferredVariantSku = String(variant?.sku || '').trim() || `${parentSku}-${sizeToken}`;
         return {
            ...variant,
            sku: claimUniqueSku(preferredVariantSku, usedSkus, next.productType, next.name),
            barcode: claimUniqueBarcode(variant?.barcode, usedBarcodes)
         };
      });
   }

   if (next.sizeChartData !== undefined) {
      next.sizeChartData = normalizeSizeChartData(next.sizeChartData);
   }

   return next;
}

module.exports = {
   collectCodesFromList,
   normalizeSizeChartData,
   prepareProductPayload
};
