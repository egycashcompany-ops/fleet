const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const carsLogSchema = {


  car_code: { type: String, require: false},
  driver: { type: String, require: false},
  driver2: { type: String, require: false},
  date: { type: Date, require: false},

  out_num: { type: String, require: false},
  in_num: { type: String, require: false},
  km: { type: String, require: false},
  notes : { type: String, require: false},

  deleted: { type: Number, require: false},
  deleted_by: { type: String, require: false},
  deleted_date: { type: Date, require: false},
  added_by: { type: String, require: false},
  added_date: { type: Date, require: false}

}

let EventCarsLog = mongoose.model('EventCarsLog', carsLogSchema, 'cars_log');

module.exports = EventCarsLog