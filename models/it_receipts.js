const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const receiptSchema = {

  main_banks: { type: Array, require: false},
  bank_branches: { type: Array, require: false},
  areas: { type: Array, require: false},
  currencys: { type: Array, require: false},
  leaders: { type: Array, require: false},
  types: { type: Array, require: false},
  cars_type: { type: Array, require: false},
  tar5es: { type: Array, require: false},
  company_branches: { type: Array, require: false}

}

let Event_it_receipts = mongoose.model('Event_it_receipts', receiptSchema, 'it_receipts');

module.exports = Event_it_receipts