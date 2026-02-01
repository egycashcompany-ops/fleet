const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const tashSchema = {

  date: { type: Date, require: false},
  car_num: { type: String, require: false},
  driver1: { type: String, require: false},
  driver2: { type: String, require: false},
  leader: { type: String, require: false},
  emp1: { type: String, require: false},
  emp2: { type: String, require: false},
  direction: { type: String, require: false},
  sec_bank_name : { type: String, require: false},
  time: { type: String, require: false},
  tybe: { type: String, require: false},
  notes: { type: String, require: false},
  added_by: { type: String, require: false},
  added_time: { type: Date, require: false},
  car_status:{ type: Number, require: false}

}

let EventTash = mongoose.model('EventTash', tashSchema, 'tashghela');

module.exports = EventTash;