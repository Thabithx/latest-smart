const FAQ = require('../models/FAQ');
const { isDevStore } = require('../config/database');

const DEFAULT_FAQS = require('../utils/defaultFaqs');

const devFAQs = DEFAULT_FAQS.map((faq, i) => ({ _id: `faq-${i + 1}`, ...faq }));

/** A store with no FAQs yet gets Latest Smart's starting set, once. */
let seedChecked = false;
async function seedFaqsIfEmpty() {
   if (seedChecked) return;
   seedChecked = true;
   try {
      if ((await FAQ.estimatedDocumentCount()) === 0) await FAQ.insertMany(DEFAULT_FAQS);
   } catch (err) {
      seedChecked = false;
      console.error('FAQ seed failed:', err.message);
   }
}

exports.getFAQs = async (req, res) => {
   try {
      const { category } = req.query;
      if (isDevStore()) {
         const filtered = devFAQs.filter((f) => f.isPublished && (!category || f.category === category));
         return res.status(200).json({ success: true, count: filtered.length, data: filtered });
      }
      await seedFaqsIfEmpty();
      const filter = { isPublished: true };
      if (category) filter.category = category;
      const faqs = await FAQ.find(filter).sort({ order: 1, createdAt: -1 });
      res.status(200).json({ success: true, count: faqs.length, data: faqs });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch FAQs', error: error.message });
   }
};

exports.getAllFAQs = async (req, res) => {
   try {
      if (isDevStore()) {
         return res.status(200).json({ success: true, count: devFAQs.length, data: [...devFAQs].sort((a, b) => a.order - b.order) });
      }
      await seedFaqsIfEmpty();
      const faqs = await FAQ.find().populate('createdBy', 'name').sort({ order: 1, createdAt: -1 });
      res.status(200).json({ success: true, count: faqs.length, data: faqs });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch FAQs', error: error.message });
   }
};

exports.createFAQ = async (req, res) => {
   try {
      const { question, answer, category, order, isPublished } = req.body;
      if (!question || !answer) {
         return res.status(400).json({ success: false, message: 'Question and answer are required' });
      }
      if (isDevStore()) {
         const created = {
            _id: `faq-${Date.now().toString(36)}`,
            question,
            answer,
            category: category || 'General',
            order: Number(order || devFAQs.length + 1),
            isPublished: isPublished !== undefined ? Boolean(isPublished) : true
         };
         devFAQs.push(created);
         return res.status(201).json({ success: true, message: 'FAQ created successfully', data: created });
      }
      const faq = await FAQ.create({
         question,
         answer,
         category: category || 'General',
         order: order || 0,
         isPublished: isPublished !== undefined ? isPublished : true,
         createdBy: req.user._id
      });
      res.status(201).json({ success: true, message: 'FAQ created successfully', data: faq });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create FAQ', error: error.message });
   }
};

exports.updateFAQ = async (req, res) => {
   try {
      const { question, answer, category, order, isPublished } = req.body;
      if (isDevStore()) {
         const faq = devFAQs.find((f) => f._id === req.params.id);
         if (!faq) return res.status(404).json({ success: false, message: 'FAQ not found' });
         if (question !== undefined) faq.question = question;
         if (answer !== undefined) faq.answer = answer;
         if (category !== undefined) faq.category = category;
         if (order !== undefined) faq.order = Number(order);
         if (isPublished !== undefined) faq.isPublished = Boolean(isPublished);
         return res.status(200).json({ success: true, message: 'FAQ updated successfully', data: faq });
      }
      const faq = await FAQ.findById(req.params.id);
      if (!faq) return res.status(404).json({ success: false, message: 'FAQ not found' });
      faq.question = question || faq.question;
      faq.answer = answer || faq.answer;
      faq.category = category || faq.category;
      faq.order = order !== undefined ? order : faq.order;
      faq.isPublished = isPublished !== undefined ? isPublished : faq.isPublished;
      await faq.save();
      res.status(200).json({ success: true, message: 'FAQ updated successfully', data: faq });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update FAQ', error: error.message });
   }
};

exports.deleteFAQ = async (req, res) => {
   try {
      if (isDevStore()) {
         const idx = devFAQs.findIndex((f) => f._id === req.params.id);
         if (idx === -1) return res.status(404).json({ success: false, message: 'FAQ not found' });
         devFAQs.splice(idx, 1);
         return res.status(200).json({ success: true, message: 'FAQ deleted successfully' });
      }
      const faq = await FAQ.findById(req.params.id);
      if (!faq) return res.status(404).json({ success: false, message: 'FAQ not found' });
      await faq.deleteOne();
      res.status(200).json({ success: true, message: 'FAQ deleted successfully' });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete FAQ', error: error.message });
   }
};
