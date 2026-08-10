import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
    name: string;
    role?: string;
    birthdayDate:Date;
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
    birthdayDate : {
        type:Date,
        required : true,
    }
});

export const User = model<IUser>('User', userSchema);