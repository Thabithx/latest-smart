const mongoose = require('mongoose');

// A named release of pieces, sold only between two dates. Products point at it through `product.launch`.
const launchSchema = new mongoose.Schema({
   name: {
      type: String,
      required: [true, 'Please name the launch'],
      unique: true,
      trim: true,
      maxlength: [60, 'Name can not be more than 60 characters']
   },
   line: {
      type: String,
      trim: true,
      default: '',
      maxlength: [160, 'Description can not be more than 160 characters']
   },
   startsAt: { type: Date, required: [true, 'Please choose the first day'] },
   endsAt: { type: Date, required: [true, 'Please choose the last day'] }
}, { timestamps: true });

module.exports = mongoose.model('Launch', launchSchema);
