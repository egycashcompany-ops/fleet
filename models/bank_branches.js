const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const banksbranchesSchema = {

  bank: { type: String, require: false},
  bank_ops: { type: String, require: false},
  branche_name: { type: String, require: false},
  branche_code: { type: String, require: false},
  area: { type: String, require: false}, // للعمليات
  area2: { type: String, require: false}, // للحسابات
  status: { type: Number, require: false},
  deleted: { type: Number, require: false},
  added_by: { type: String, require: false},
  deleted_by: { type: String, require: false},
  added_date: { type: String, require: false},
  deleted_date: { type: String, require: false}
}


let EventBanksbranches = mongoose.model('EventBanksbranches', banksbranchesSchema, 'bank_branches');



module.exports = EventBanksbranches