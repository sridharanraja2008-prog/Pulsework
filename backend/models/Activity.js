import mongoose from 'mongoose';

export const ACTIVITY_TYPES = [
  'admin:user_created',
  'admin:user_updated',
  'admin:user_activated',
  'admin:user_deactivated',
  'team:created',
  'team:updated',
  'team:member_added',
  'team:member_removed',
  'project:created',
  'project:updated',
  'project:status_changed',
  'task:created',
  'task:assigned',
  'task:status_changed',
  'task:priority_changed',
  'task:due_date_changed',
  'task:updated',
  'task:comment_added',
];

export const ACTIVITY_CATEGORIES = ['admin', 'team', 'project', 'task', 'comment'];

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ACTIVITY_TYPES,
    },
    category: {
      type: String,
      required: true,
      enum: ACTIVITY_CATEGORIES,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    performedByName: {
      type: String,
      default: '',
      trim: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    targetUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    targetTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    targetProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    targetTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ targetUsers: 1, createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);
export default Activity;
