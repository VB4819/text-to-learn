import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    topic: { type: String, required: true, trim: true }, // the user's original prompt
    creator: { type: String, required: true, index: true }, // Auth0 `sub`
    modules: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Module' }],
    tags: [{ type: String, trim: true }],
    generatedBy: { type: String, enum: ['gemini', 'template'], default: 'gemini' },
  },
  { timestamps: true }
);

export default mongoose.model('Course', courseSchema);
