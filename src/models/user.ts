import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
    name: string;
    role?: string;
    birthDate:Date;
}

const userSchema = new Schema<IUser>({
    name: { 
        type: String, 
        required: true, 
        index: true 
    },
    role: {
        type: String,
        default: 'Developer'
    },
    birthDate : {
        type:Date,
        required : true,
    }
});

export const User = model<IUser>('User', userSchema);