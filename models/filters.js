const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const filters_Schema = {

  user: { type: String, require: false},
  filter1: { type: Array, require: false},
  filter2: { type: Array, require: false},
  filter3: { type: Array, require: false}

}

let Event12 = mongoose.model('Event12', filters_Schema, 'filters');

module.exports = Event12