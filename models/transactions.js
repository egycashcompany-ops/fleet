const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const transactionSchema = {

  main_bank: { type: String, require: true},
  sec_bank: { type: String, require: true},
  receipt_num: { type: String, require: false},
  vault_receipt_num: { type: String, require: false},
  rec_date: { type: Date, require: false},
  from_code: { type: String, require: false},
  from_name: { type: String, require: false},
  to_code: { type: String, require: false},
  to_name: { type: String, require: false},
  type: { type: String, require: false},
  currencies: { type: Array, require: false},
  values: { type: Array, require: false},
  area: { type: String, require: false},
  notes: { type: String, require: false},
  leader1: { type: String, require: false},
  spe1_1: { type: String, require: false},
  spe1_2: { type: String, require: false},
  driver1: { type: String, require: false},
  leader1_code: { type: String, require: false},
  spe1_1_code: { type: String, require: false},
  spe1_2_code: { type: String, require: false},
  driver1_code: { type: String, require: false},
  car_num1: { type: String, require: false},
  treasurer_receive: { type: String, require: false},
  treasurer_receive2: { type: String, require: false},
  treasurer_receive_date: { type: Date, require: false},
  treasurer_delivery: { type: String, require: false},
  treasurer_delivery_date: { type: Date, require: false},
  vault_no: { type: Number, require: false},
  Rack_no: { type: Number, require: false},
  bag: { type: Number, require: false},
  cartoon: { type: Number, require: false},
  box: { type: Number, require: false},
  input_date: { type: Date, require: false},
  status: { type: Number, require: false},
  bag_seals: { type: Array, require: false},
  box_seals: { type: Array, require: false},
  del_date: { type: Date, require: false},
  leader2: { type: String, require: false},
  spe2_1: { type: String, require: false},
  spe2_2: { type: String, require: false},
  driver2: { type: String, require: false},
  leader2_code: { type: String, require: false},
  spe2_1_code: { type: String, require: false},
  spe2_2_code: { type: String, require: false},
  driver2_code: { type: String, require: false},
  car_num2: { type: String, require: false},
  received: { type: Number, require: false},
  received_user: { type: String, require: false},
  received_date: { type: Date, require: false},
  deleted: { type: Number, require: false},
  deleted_user: { type: String, require: false},
  deleted_date: { type: Date, require: false},
  input_user: { type: String, require: false},
  input_user2: { type: String, require: false},
  serial: { type: Boolean, require: false},
  denominations : { type: Array, require: false}

}


let Event_transactions = mongoose.model('Event_transactions', transactionSchema, 'transactions');



module.exports = Event_transactions