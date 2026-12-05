  import {Achievement, Exercise, Food, Goal, Guide, MealLog, WorkoutPlan, WorkoutPlanExercise} from "./table.types";
import axios from "axios";
import { API_URL } from "@/constants/DBAPI";
import { getUserId } from "./authState";
// make a filter function
// Done

// Filter function e.g. get({paramname: value})
// Update to filters. 
// Format:
// {column_name: {
//      filter: value,
//      filter: value,
//      ...
//      }}
// This is so  the unlrelated properties don't get recommended
type AllowedOp =
  | 'eq' | 'ne' | 'gte' | 'gt' | 'lte' | 'lt'
  | 'not' | 'in' | 'notIn' | 'like' | 'notLike'
  | 'iLike' | 'notILike' | 'regexp' | 'notRegexp'
  | 'iRegexp' | 'notIRegexp' | 'between' | 'notBetween'
  | 'overlap' | 'contains' | 'contained' | 'adjacent'
  | 'strictLeft' | 'strictRight' | 'noExtendRight' | 'noExtendLeft'
  | 'and' | 'or' | 'any' | 'all' | 'values' | 'col';

type Filter<T> = {
  [K in keyof T]?: {
    [O in AllowedOp]?: any
  } | T[K]
}
//* not implemented yet
async function dropall(): Promise<void>{
  try {
  const apiUrl = await API_URL();
  await axios.delete(`${apiUrl}/api/foods`)
  } catch(err){console.error('Can\'t drop | wont drop', err)}
}


class AchievementDBModal {
/* commenting for a while 5th dec 2026
  static async get(filter?: Filter<Achievement>): Promise<Achievement[]> {
    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
const apiUrl = await API_URL();
const userId = await getUserId();
if (!userId) {
  console.error('❌ AchievementDBModal: No user ID available');
  return [];
}
const rawResult = await axios.get(`${apiUrl}/api/users/${userId}/achievements${params}`).then(res=>res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []


  }
  */
  //////////////////////////////////////
  // new code pasted on 5th Dec 2026
  static async get(filter?: Filter<Achievement>): Promise<Achievement[]> {
  try {
    const apiUrl = await API_URL();
    const userId = await getUserId();

    if (!userId) {
      console.error('AchievementDBModal: No user ID available');
      return [];
    }

    const params = filter && Object.keys(filter).length > 0
      ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
      : '';

    // 1. Fetch all available achievements
    const allResponse = await axios.get(
      `${apiUrl}/api/users/${userId}/achievements${params}`
    );

    // 2. Fetch achievements earned by current user
    const earnedResponse = await axios.get(
      `${apiUrl}/api/users/${userId}/achievements/users/${userId}`
    );

    // 3. Extract arrays from responses
    const extractArray = (response: any): any[] => {
      const data = response.data;

      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.data)) return data.data;

      return [];
    };

    const allAchievements = extractArray(allResponse);
    const earnedAchievements = extractArray(earnedResponse);

    console.log('All Achievements:', allAchievements);
    console.log('Earned Achievements:', earnedAchievements);

    // 4. Create a set of earned achievement IDs
    const earnedIds = new Set(
      earnedAchievements.map((item: any) =>
        Number(item.achievement_id ?? item.id)
      )
    );

    // 5. Combine achievements with completion status
    const mergedAchievements = allAchievements.map((achievement: any) => {
      const achievementId = Number(
        achievement.achievement_id ?? achievement.id
      );

      const earnedRecord = earnedAchievements.find((item: any) =>
        Number(item.achievement_id ?? item.id) === achievementId
      );

      return {
        ...achievement,
        id: achievementId,
        title: achievement.name,
        category: achievement.type,
        completed: earnedIds.has(achievementId),
        achieved_at: earnedRecord?.achieved_at ?? null
      };
    });

    console.log('Merged Achievements:', mergedAchievements);

    return mergedAchievements as Achievement[];

  } catch (error) {
    console.error('AchievementDBModal.get error:', error);
    throw error;
  }
}
  
  //////////////////////////////////////
  static async update(payload: Partial<Achievement>): Promise<void>{
    // Only the completed and progress properties may be updated. the progress may only rise too 100

    const submit = {
      progress: payload.progress
    }
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ AchievementDBModal: No user ID available for update');
      return;
    }
    const apiUrl = await API_URL();
    const url = `${apiUrl}/api/users/${userId}/achievements/${payload.id}`;
   await axios.put(url, submit)


    
  }

  
  static async delete(foodId: number): Promise<void> {
    if (!foodId) {
      console.error('❌ FoodDBModal.delete: foodId is missing');
      return;
    }

    const apiUrl = await API_URL();
    console.log('🗑️ FoodDBModal.delete →', foodId);

    await axios.delete(`${apiUrl}/api/foods/${foodId}`);
  }
  
}


////////////////////////////////////////////////////////////////////////
/*
class AchievementDBModal {
  // Get all achievement rules from achievements table
  static async getAll(): Promise<Achievement[]> {
    try {
      const apiUrl = await API_URL();

      const response = await axios.get(`${apiUrl}/api/achievements`);

      console.log('All achievements raw response:', response.data);

      const result = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];

      return result;
    } catch (error) {
      console.error('❌ AchievementDBModal: Error fetching all achievements:', error);
      return [];
    }
  }

  // Get only achievements earned by current user from user_achievements table
  static async getUserAchievements(): Promise<any[]> {
    try {
      const apiUrl = await API_URL();
      const userId = await getUserId();

      if (!userId) {
        console.error('❌ AchievementDBModal: No user ID available');
        return [];
      }

      const response = await axios.get(
        `${apiUrl}/api/users/${userId}/achievements`
      );

      console.log('User achievements raw response:', response.data);

      const result = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];

      return result;
    } catch (error) {
      console.error('❌ AchievementDBModal: Error fetching user achievements:', error);
      return [];
    }
  }

  // Get all achievements and mark completed true/false
  static async get(): Promise<any[]> {
    try {
      const allAchievements = await this.getAll();
      const userAchievements = await this.getUserAchievements();

      const earnedIds = userAchievements.map((ua: any) =>
        ua.achievement_id || ua.id
      );

      const mergedAchievements = allAchievements.map((achievement: any) => {
        const earnedAchievement = userAchievements.find((ua: any) =>
          (ua.achievement_id || ua.id) === achievement.achievement_id
        );

        return {
          ...achievement,
          id: achievement.achievement_id,
          title: achievement.name,
          category: achievement.type,
          xp: achievement.required_count,
          completed: earnedIds.includes(achievement.achievement_id),
          achieved_at: earnedAchievement?.achieved_at || null,
        };
      });

      console.log('Merged achievements:', mergedAchievements);

      return mergedAchievements;
    } catch (error) {
      console.error('❌ AchievementDBModal: Error merging achievements:', error);
      return [];
    }
  }

  static async update(payload: Partial<Achievement>): Promise<void> {
    const submit = {
      progress: payload.progress,
    };

    const userId = await getUserId();

    if (!userId) {
      console.error('❌ AchievementDBModal: No user ID available for update');
      return;
    }

    const apiUrl = await API_URL();
    const url = `${apiUrl}/api/users/${userId}/achievements/${payload.id}`;

    await axios.put(url, submit);
  }
}
*/
////////////////////////////////////////////////////////////////////////

class ExerciseDBModal {
  static async get(filter?: Filter<Exercise>): Promise<Exercise[]> {

    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    const apiUrl = await API_URL();
    const rawResult = await axios.get(`${apiUrl}/api/exercises${params}`).then(res=>res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []
  }

  static async getById(id: number): Promise<Exercise | null> {
    //TODO: Learn how to request from  property
const apiUrl = await API_URL();
const rawResult = await axios.get(`${apiUrl}/api/exercises?exercise_id=${id}`);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult[0] : null;  }
	
static async insert(content: Partial<Exercise>): Promise<Exercise> {

  const submit = {
    name: content.name,
    description: content.description,
    type: content.type,
    measurement_type: content.measurement_type,
    difficulty_level: content.difficulty_level,
    target_muscle_group: content.target_muscle_group
  };

  try {
    const apiUrl = await API_URL();
    const response = await axios.post(`${apiUrl}/api/exercises`, submit);

    console.log('✅ Exercise inserted:', response.data);

    return response.data;

  } catch (error: any) {

    console.error(
      '❌ Exercise insert failed:',
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.error || 'Failed to create exercise'
    );
  }
}	
	
}

class GuideDBModal {
  static async get(filter?: Filter<Guide>): Promise<Guide[]> {
    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    const apiUrl = await API_URL();
    const rawResult = await axios.get(`${apiUrl}/api/workout-plans${params}`).then(res => res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []
  }

}

class FoodDBModal {
  static async get(filter?: Filter<Food>): Promise<Food[]> {
    
    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    // Iterate over the filter object and append to params string
    
    const apiUrl = await API_URL();
    const url = `${apiUrl}/api/foods${params}`
    const res = await axios.get(url).then(res => res.data.data);
    return Array.isArray(res) && res.length > 0 ? res : []
  }
  static async createEntry(payload: Partial<Food>): Promise<void> {
    const apiUrl = await API_URL();
    const url = `${apiUrl}/api/foods`;
    await axios.post(url, payload)
  }
  static async insert(content: Partial<Food>): Promise<Food>{
      const submit = {
        name: content.name,
        calories: content.calories,
        protein: content.protein,
        carbs: content.carbs,
        fat: content.fat,
        serving_size: content.serving_size,
        serving_unit_id: content.serving_unit_id
      }
      try {
        const apiUrl = await API_URL();
        const response = await axios.post(`${apiUrl}/api/foods`, submit);
        console.log('✅ FoodDBModal: Food inserted successfully:', response.data);
        return response.data;
      } catch (error: any) {
        console.error('❌ FoodDBModal: Error inserting food:', error.response?.data || error.message);
        throw new Error(error.response?.data?.error || 'Failed to create food entry');
      }
  }
  static async delete(foodId: number): Promise<void> {
    if (!foodId) {
      console.error('❌ FoodDBModal.delete: foodId is missing');
      return;
    }

    const apiUrl = await API_URL();
    console.log('🗑️ FoodDBModal.delete →', foodId);

    await axios.delete(`${apiUrl}/api/foods/${foodId}`);
  }
  

}
class MealLogDBModal {
  static async get(filter?: Filter<MealLog>): Promise<MealLog[]> {
    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    // Iterate over the filter object and append to params string
    const userId = await getUserId();
    console.log("User id for meal log: ", userId);
    if (!userId) {
      console.error('❌ MealLogDBModal: No user ID available');
      return [];
    }
    const apiUrl = await API_URL();
    const rawResult = await axios.get(`${apiUrl}/api/users/${userId}/meal-logs${params}`).then(res => res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []
  }
  static async create(content: Partial<MealLog>): Promise<void> {
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ MealLogDBModal: No user ID available for create');
      throw new Error('User not authenticated');
    }
    try {
      const apiUrl = await API_URL();
      const response = await axios.post(`${apiUrl}/api/users/${userId}/meal-logs`, content);
      console.log('✅ MealLogDBModal: Meal log created successfully:', response.data);
    } catch (error: any) {
      console.error('❌ MealLogDBModal: Error creating meal log:', error.response?.data || error.message);
      throw new Error(error.response?.data?.error || 'Failed to log meal');
    }
  }
  /*
  static async delete(mealId: number): Promise<void> {
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ MealLogDBModal: No user ID available for delete');
      throw new Error('User not authenticated');
    }
    const apiUrl = await API_URL();
    await axios.delete(`${apiUrl}/api/users/${userId}/meal-logs/${mealId}`)
      .then(res => console.log('✅ MealLogDBModal: Meal log deleted successfully:', res.data))
      .catch(err => {
        console.error('❌ MealLogDBModal: Error deleting meal log:', err.response?.data || err.message);
        throw new Error(err.response?.data?.error || 'Failed to delete meal log');
      });
  }
  */
  ////////////////////////////////
  static async delete(logId: number): Promise<void> {
    const apiUrl = await API_URL();
    const userId = await getUserId();

    if (!userId) {
      throw new Error('No userId available for deleting meal log');
    }

    console.log('🗑️ DELETE MealLog →', `${apiUrl}/api/users/${userId}/meal-logs/${logId}`);

    await axios.delete(
      `${apiUrl}/api/users/${userId}/meal-logs/${logId}`
    );
  }
  ////////////////////////////////
}
class WorkoutPlanExerciseDBModal {
  static async get(filter?: Filter<WorkoutPlanExercise>): Promise<WorkoutPlanExercise[]> {
    console.log("WPE filter", filter)
    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    // Iterate over the filter object and append to params string
    console.log("WPE param", params)
    const apiUrl = await API_URL();
    const rawResult = await axios.get(`${apiUrl}/api/workout-plan-exercises${params}`).then(res => res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []
  }
}
class WorkoutPlanDBModal {
  static async get(filter?: Filter<WorkoutPlan>): Promise<WorkoutPlan[]> {

    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    // Iterate over the filter object and append to params string
  
    const apiUrl = await API_URL();
    const rawResult = await axios.get(`${apiUrl}/api/workout-plans${params}`).then(res => res.data.data);
    console.log("Raw results for WorkoutPlan array: ", rawResult )

    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []
  }
  /*
  static async insert(content: Partial<WorkoutPlan>): Promise<void>{
     
	 console.log("workoutDBModal: Before insert in DB, reward: " , content.reward);
	 
    const apiUrl = await API_URL();
    const res = await axios.post(`${apiUrl}/api/workout-plans`,content).then(res => 
	console.log('Inserted successfully: ', res.data))
	.catch(err => console.log('Error inserting', err));
	return res.data.data;
  }
  */
  
  //////////////////////////////////////
  static async insert(content: Partial<WorkoutPlan>): Promise<any> {
  try {
    console.log(
      "workoutDBModal: Before insert in DB, reward:",
      content.reward
    );

    const apiUrl = await API_URL();

    const response = await axios.post(
      `${apiUrl}/api/workout-plans`,
      content
    );

    console.log("Inserted successfully:", response.data);

    return response.data;

  } catch (err) {
    console.log("Error inserting", err);
    throw err;
  }
}
  //////////////////////////////////////
}

class GoalDBModal {
  static async get(filter?: Filter<Goal> ): Promise<Goal[]> {

    let params = filter && Object.keys(filter).length > 0
                  ? '?filters=' + encodeURIComponent(JSON.stringify(filter))
                  : '';
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ GoalDBModal: No user ID available');
      return [];
    }
    const apiUrl = await API_URL();
    const  rawResult = await axios.get(`${apiUrl}/api/users/${userId}/goals${params}`).then(res => res.data.data);
    return Array.isArray(rawResult) && rawResult.length > 0 ? rawResult : []

  }
  
  static async updateGoal(id: number, updates: Partial<Goal>): Promise<void>{
    // Only the completed column may be updated
    // since it's single maybe just making the updates as a boolean is better but just in case
    const submit = {
        // Note: Goal interface doesn't have completed field, might need to use target_value or other field
        //...updates
    }
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ GoalDBModal: No user ID available for update');
      return;
    }
    const apiUrl = await API_URL();
    await axios.put(`${apiUrl}/api/users/${userId}/goals/${id}`, submit).then(res => console.log('Updated successfully: ', res.data))
  }
/*
  static async insert(content: Partial<Goal>): Promise<void>{
    const userId = await getUserId();
    if (!userId) {
      console.error('❌ GoalDBModal: No user ID available for insert');
      return;
    }
    const apiUrl = await API_URL();
    await axios.post(`${apiUrl}/api/users/${userId}/goals`,content).then(res => console.log('Inserted successfully: ', res.data))
                                                            .catch(err => console.log('Error inserting', err));
  }
  */
 /////////////////////////////////////////////////////////
 static async insert(content: Partial<Goal>): Promise<Goal> {
  const userId = await getUserId();

  if (!userId) {
    console.error('❌ GoalDBModal: No user ID available for insert');
    throw new Error('No user ID available');
  }

  const apiUrl = await API_URL();

  console.log('GoalDBModal: Before insert in DB:', content);

  try {
    const response = await axios.post(
      `${apiUrl}/api/users/${userId}/goals`,
      content
    );

    console.log('Goal inserted successfully:', response.data);

    return response.data;
  } catch (err: any) {
    console.log('Error inserting goal:', err.response?.data || err.message);
    throw err;
  }
}
 /////////////////////////////////////////////////////////
}
export { AchievementDBModal, ExerciseDBModal, GuideDBModal, WorkoutPlanExerciseDBModal, FoodDBModal, dropall, WorkoutPlanDBModal, GoalDBModal, MealLogDBModal };


