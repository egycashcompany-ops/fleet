const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const CitesSchema = {
  id: { type: Number, require: false },
  governorate_id: { type: Number, require: false },
  city_name_ar: { type: String, require: false },
  city_name_en: { type: String, require: false },

  added_by: { type: String, require: false },
  added_time: { type: Date, require: false },
  deleted: { type: Number, require: false },
  deleted_by: { type: String, require: false },
  deleted_time: { type: Date, require: false },
  edit_by: { type: String, require: false },
  edit_time: { type: Date, require: false }
}

let Event_citys = mongoose.model('Event_citys', CitesSchema, 'citys');

module.exports = Event_citys