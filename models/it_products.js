const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const productSchema = {

  brand: { type: String, require: false},
  model: { type: String, require: false},
  sn: { type: String, require: false},
  st: { type: String, require: false},
  description: { type: String, require: false},
  type: { type: String, require: false},
  vendor: { type: String, require: false},
  warranty_date: { type: Date, require: false},
  added_date: { type: Date, require: false},
  taken: { type: String, require: false},
  back: { type: String, require: false},
  deleted: { type: String, require: false},
  price: { type: String, require: false},
  user_name: { type: String, require: false}

}

let Event_it_products = mongoose.model('Event_it_products', productSchema, 'it_products');

module.exports = Event_it_products