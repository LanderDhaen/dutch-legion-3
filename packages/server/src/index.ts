import { Layer } from "effect"
import { DatabaseService } from "@/database"
import { MemberService } from "@/services/member"

export const server = Layer.mergeAll(
  DatabaseService.layer,
  MemberService.layer,
)