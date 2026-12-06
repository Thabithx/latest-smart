const mongoose = require('mongoose');
const slugify = require('slugify');

const categorySchema = new mongoose.Schema({
   name: {
      type: String,
      required: [true, 'Please add a category name'],
      unique: true,
      trim: true,
      maxlength: [50, 'Name can not be more than 50 characters']
   },
   slug: String,
   description: {
      type: String,
      maxlength: [500, 'Description can not be more than 500 characters']
   },
   image: {
      type: String,
      default: ''
   },
   seoTitle: {
      type: String,
      default: ''
   },
   seoDescription: {
      type: String,
      default: ''
   },
   sortOrder: {
      type: Number,
      default: 0
   },
   collectionType: {
      type: String,
      enum: ['manual', 'automated'],
      default: 'manual'
   },
   rules: [
      {
         field: String, // 'tag' | 'price' | 'vendor' | 'productType'
         operator: String, // 'equals' | 'contains' | 'gt' | 'lt'
         value: String
      }
   ],
   isPublished: {
      type: Boolean,
      default: true
   },
   productIds: {
      type: [String],
      default: []
   },
   createdAt: {
      type: Date,
      default: Date.now
   }
});

// Create category slug from the name
categorySchema.pre('save', async function () {
   this.slug = slugify(this.name, { lower: true });
});

module.exports = mongoose.model('Category', categorySchema);
