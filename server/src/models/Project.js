const mongoose = require('mongoose');

const PROJECT_STATUSES = ['active', 'on-hold', 'completed'];

function sanitizeProject(_doc, ret) {
  delete ret.__v;
  return ret;
}

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required.'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters.'],
      maxlength: [120, 'Project name cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: 'Status must be active, on-hold, or completed.',
      },
      default: 'active',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required.'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    members: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      default: [],
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeProject },
    toObject: { transform: sanitizeProject },
  }
);

// Indexes for role-scoped project listing (owner and member lookups).
projectSchema.index({ owner: 1 });
projectSchema.index({ members: 1 });

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;
module.exports.PROJECT_STATUSES = PROJECT_STATUSES;
