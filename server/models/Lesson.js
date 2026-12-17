import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    module: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true, index: true },
    order: { type: Number, required: true },
    objectives: [{ type: String }],
    // Flexible structured blocks: heading | paragraph | code | video | mcq
    // Empty until the lesson is first opened (lazy generation saves AI tokens).
    content: { type: [mongoose.Schema.Types.Mixed], default: [] },
    isEnriched: { type: Boolean, default: false },
    hinglishText: { type: String, default: '' }, // cached translation for TTS
  },
  { timestamps: true }
);

export default mongoose.model('Lesson', lessonSchema);
