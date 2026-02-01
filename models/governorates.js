const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const GovernoratesSchema = {
  id: { type: Number, require: false},
  province_id: { type: Number, require: false},
  governorate_name_ar: { type: String, require: false},
  governorate_name_en: { type: String, require: false}

}

let Event_governorates = mongoose.model('Event_governorates', GovernoratesSchema, 'governorates');

module.exports = Event_governorates