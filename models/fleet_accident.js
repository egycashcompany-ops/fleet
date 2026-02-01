const e = require('express');
const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const accidentSchema = {

  date_accident: { type: Date, require: false},
  car_code: { type: String, require: false},
  culprit: { type: String, require: false},
  statement: { type: String, require: false},
  company_account: { type: String, require: false},
  amount_collected: { type: String, require: false},
  notes: { type: String, require: false},
  paid: { type: String, require: false},
  finsh_status_color: { type: String, require: false},


  deleted: { type: Number, require: false},
  deleted_user: { type: String, require: true},
  deleted_date: { type: Date, require: false},

  added_by: { type: String, require: false},
  added_date : { type: Date, require: false},

  edited_by: { type: Array, require: false},
  edited_date: { type: Array, require: false},
}

let Eventaccident = mongoose.model('Eventaccident', accidentSchema, 'fleet_accident');

module.exports = Eventaccident