const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const contractorSchema = {

  car_type: { type: String, require: false},
  car_code: { type: String, require: false},
  plate_num: { type: String, require: false},
  chassis_num: { type: String, require: false},
  motor_num: { type: String, require: false},
  joining_date: { type: Date, require: false},
  expiry_date: { type: Date, require: false},
  licens: { type: String, require: false},
  branch: { type: String, require: false},
  department: { type: String, require: false},
  deleted: { type: Number, require: false},
  status : { type: Number, require: false},
  driver: { type: String, require: false},

  issi: { type: String, require: false},
  sn_motorola: { type: String, require: false}

}

let Event_fleet = mongoose.model('Event_fleet', contractorSchema, 'cars');

module.exports = Event_fleet