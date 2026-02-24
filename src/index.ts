import type { CommandsRegistry } from "./commands.js";
import { 
registerCommand, 
runCommand, 
handlerLogin, 
handlerRegister, 
handlerReset, 
handlerUsers ,
handlerAgg , 
handlerAddFeed , 
handlerFeeds, 
handlerFollow,
handlerFollowing,
middlewareLoggedIn,
handlerUnfollow,
handlerBrowse
} from "./commands.js";

async function main() {
  const registry: CommandsRegistry = {};
  registerCommand(registry, "browse", middlewareLoggedIn(handlerBrowse));   
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "reset", handlerReset);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "agg", handlerAgg);
  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
  registerCommand(registry, "feeds", handlerFeeds);
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));

const argv = process.argv.slice(2); // remove node + script path

  if (argv.length < 1) {
    console.error("not enough arguments provided");
    process.exit(1);
  }

  const [cmdName, ...args] = argv;

  try {
    await runCommand(registry, cmdName, ...args);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(msg);
    process.exit(1);
  }

  process.exit(0);
}

main();
