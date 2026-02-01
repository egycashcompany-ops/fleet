const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const banksSchema = {

  bank_name: { type: String, require: false},
  bank_name_arabic: { type: String, require: false},
  bank_slogan: { type: String, require: false},
  bank_slogan_arabic: { type: String, require: false},
  bank_code: { type: Number, require: false},
  status: { type: Number, require: false},
  deleted: { type: Number, require: false},
  added_by: { type: String, require: false},
  deleted_by: { type: String, require: false},
  added_date: { type: Date, require: false},
  deleted_date: { type: String, require: false},
  bank_name_ops: { type: String, require: false}
}


let EventBanks = mongoose.model('EventBanks', banksSchema, 'banks');



module.exports = EventBanks