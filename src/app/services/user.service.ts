import { Injectable } from '@angular/core';
import { Firestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit, DocumentData, DocumentReference, CollectionReference, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';
import { User, UserRole, Address, UserProfile } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private usersCollection: CollectionReference<DocumentData>;

  constructor(private firestore: Firestore) {
    this.usersCollection = collection(this.firestore, 'users');
  }

  // Create a new user
  async createUser(userData: Partial<User>): Promise<string> {
    try {
      const userDoc = await addDoc(this.usersCollection, {
        ...userData,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        role: UserRole.CUSTOMER,
        addresses: [],
        isEmailVerified: false
      });
      return userDoc.id;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  // Get user by ID
  async getUserById(userId: string): Promise<User | null> {
    try {
      const userDoc = doc(this.firestore, 'users', userId);
      const userSnapshot = await getDoc(userDoc);
      
      if (userSnapshot.exists()) {
        const userData = userSnapshot.data() as any;
        return {
          ...userData,
          createdAt: userData.createdAt?.toDate() || new Date(),
          updatedAt: userData.updatedAt?.toDate() || new Date(),
          lastLoginAt: userData.lastLoginAt?.toDate()
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  // Update user
  async updateUser(userId: string, updateData: Partial<User>): Promise<void> {
    try {
      const userDoc = doc(this.firestore, 'users', userId);
      await updateDoc(userDoc, {
        ...updateData,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // Update user profile
  async updateUserProfile(userId: string, profileData: Partial<UserProfile>): Promise<void> {
    try {
      const userDoc = doc(this.firestore, 'users', userId);
      await updateDoc(userDoc, {
        ...profileData,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  // Add address to user
  async addAddress(userId: string, address: Omit<Address, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const userDoc = doc(this.firestore, 'users', userId);
      const addressData = {
        ...address,
        id: this.generateId(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const user = await this.getUserById(userId);
      if (user) {
        const addresses = [...user.addresses, addressData];
        await this.updateUser(userId, { addresses });
        return addressData.id;
      }
      throw new Error('User not found');
    } catch (error) {
      console.error('Error adding address:', error);
      throw error;
    }
  }

  // Update address
  async updateAddress(userId: string, addressId: string, addressData: Partial<Address>): Promise<void> {
    try {
      const user = await this.getUserById(userId);
      if (user) {
        const addresses = user.addresses.map(addr => 
          addr.id === addressId 
            ? { ...addr, ...addressData, updatedAt: new Date() }
            : addr
        );
        await this.updateUser(userId, { addresses });
      }
    } catch (error) {
      console.error('Error updating address:', error);
      throw error;
    }
  }

  // Remove address
  async removeAddress(userId: string, addressId: string): Promise<void> {
    try {
      const user = await this.getUserById(userId);
      if (user) {
        const addresses = user.addresses.filter(addr => addr.id !== addressId);
        await this.updateUser(userId, { addresses });
      }
    } catch (error) {
      console.error('Error removing address:', error);
      throw error;
    }
  }

  // Get users by role
  async getUsersByRole(role: UserRole): Promise<User[]> {
    try {
      const q = query(
        this.usersCollection,
        where('role', '==', role),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          uid: doc.id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          lastLoginAt: data.lastLoginAt?.toDate()
        };
      });
    } catch (error) {
      console.error('Error getting users by role:', error);
      throw error;
    }
  }

  // Update user role
  async updateUserRole(userId: string, newRole: UserRole): Promise<void> {
    try {
      await this.updateUser(userId, { role: newRole });
    } catch (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  }

  // Update last login
  async updateLastLogin(userId: string): Promise<void> {
    try {
      await this.updateUser(userId, { lastLoginAt: new Date() });
    } catch (error) {
      console.error('Error updating last login:', error);
      throw error;
    }
  }

  // Check if user exists
  async userExists(userId: string): Promise<boolean> {
    try {
      const user = await this.getUserById(userId);
      return user !== null;
    } catch (error) {
      console.error('Error checking if user exists:', error);
      return false;
    }
  }

  // Generate unique ID
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
